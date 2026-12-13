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
  private readonly output: NodeJS.WritableStream;
  private readonly buffer: string[] = [];
  private waiter: ((line: string | null) => void) | null = null;
  private ended = false;

  constructor(options: PromptOptions = {}) {
    this.output = options.output ?? process.stdout;
    this.rl = createInterface({
      input: options.input ?? process.stdin,
      output: this.output,
    });

    this.rl.on("line", (line) => {
      const waiter = this.waiter;
      if (waiter) {
        this.waiter = null;
        waiter(line);
      } else {
        this.buffer.push(line);
      }
    });

    this.rl.on("close", () => {
      this.ended = true;
      const waiter = this.waiter;
      this.waiter = null;
      waiter?.(null);
    });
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

  onInterrupt(handler: () => void): void {
    this.rl.on("SIGINT", handler);
  }

  close(): void {
    this.rl.close();
  }
}
