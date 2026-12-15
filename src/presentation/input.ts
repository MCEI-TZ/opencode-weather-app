import { createInterface, type Interface } from "node:readline";

export interface PromptOptions {
  input?: NodeJS.ReadableStream;
  output?: NodeJS.WritableStream;
}

/**
 * Lector de líneas que no pierde entrada: guarda en un buffer las que llegan
 * antes de que se pidan y resuelve `null` cuando la entrada se cierra (EOF).
 */
export class LinePrompt {
  private readonly rl: Interface;
  readonly input: NodeJS.ReadStream;
  readonly output: NodeJS.WritableStream;
  private readonly buffer: string[] = [];
  private waiter: ((line: string | null) => void) | null = null;
  private ended = false;

  constructor(options: PromptOptions = {}) {
    this.input = (options.input ?? process.stdin) as NodeJS.ReadStream;
    this.output = options.output ?? process.stdout;
    this.rl = createInterface({
      input: this.input,
      output: this.output,
    });

    this.rl.on("line", (line) => {
      if (this.waiter === null) {
        this.buffer.push(line);
        return;
      }
      this.resolveWaiter(line);
    });

    this.rl.on("close", () => {
      this.ended = true;
      this.resolveWaiter(null);
    });
  }

  private resolveWaiter(line: string | null): void {
    const waiter = this.waiter;
    if (waiter === null) return;
    this.waiter = null;
    waiter(line);
  }

  /** Muestra la pregunta y devuelve la línea escrita, sin espacios sobrantes. */
  ask(question: string): Promise<string | null> {
    this.output.write(question);

    const buffered = this.buffer.shift();
    if (buffered !== undefined) return Promise.resolve(buffered.trim());
    if (this.ended) return Promise.resolve(null);

    return new Promise((resolve) => {
      this.waiter = (line) => resolve(line === null ? null : line.trim());
    });
  }

  /** True solo cuando entrada y salida son una terminal interactiva. */
  get isInteractive(): boolean {
    return (
      this.input.isTTY === true && (this.output as { isTTY?: boolean }).isTTY === true
    );
  }

  /** Pausa el lector de líneas (lo usa el selector en modo raw). */
  pause(): void {
    this.rl.pause();
  }

  /** Reanuda el lector de líneas tras una pausa del selector. */
  resume(): void {
    this.rl.resume();
  }

  /** Líneas completas que ya llegaron pero nadie ha pedido todavía. */
  get bufferedCount(): number {
    return this.buffer.length;
  }

  /** Descarta las líneas bufferizadas después del índice indicado. */
  discardBufferedLinesAfter(count: number): void {
    if (this.buffer.length > count) this.buffer.length = count;
  }

  onInterrupt(handler: () => void): void {
    this.rl.on("SIGINT", handler);
  }

  close(): void {
    this.rl.close();
  }
}
