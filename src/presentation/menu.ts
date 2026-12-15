import type { MenuOption } from "../types/MenuOption.ts";
import type { Settings } from "../types/Settings.ts";
import type { TemperatureUnit } from "../types/Weather.ts";
import { PLAIN_STYLER, getTheme, type Styler } from "../utils/colors.ts";
import { BORDER } from "../utils/constants.ts";
import { unitSymbol } from "../utils/format.ts";
import type { LinePrompt } from "./input.ts";
import { clearScreen } from "./screen.ts";

export type SelectKey = "up" | "down" | "enter" | "escape" | "cancel";

export interface SelectArgs<T> {
  prompt: LinePrompt;
  title: string;
  options: MenuOption<T>[];
  initialIndex?: number;
  /** Estilo base (el tema actual). */
  styler: Styler;
  /** Estilo a usar según el índice resaltado, para vista previa en vivo. */
  stylerForIndex?: (index: number) => Styler;
}

/** Devuelve el menú completo, terminando en el prompt de selección sin salto de línea. */
export function renderMenu(
  cityCount: number,
  unit: TemperatureUnit,
  styler: Styler = PLAIN_STYLER,
): string {
  return renderBox(
    "         WEATHER CLI",
    [
      "  1. Clima de ciudad default",
      `  2. Clima de todas las ciudades (${cityCount})`,
      "  3. Buscar y agregar ciudad",
      "  4. Eliminar ciudad",
      "  5. Establecer ciudad default",
      "  6. Pronóstico de 7 días",
      `  8. Ajustes (${unitSymbol(unit)})`,
      "  9. Salir",
    ],
    styler,
  );
}

export function renderSettingsMenu(settings: Settings, styler: Styler = PLAIN_STYLER): string {
  return renderBox(
    "         AJUSTES",
    [
      `  1. Unidad de temperatura (${unitSymbol(settings.unit)})`,
      `  2. Tema del menú (${getTheme(settings.theme).name})`,
      "  3. Volver",
    ],
    styler,
  );
}

function renderBox(title: string, optionLines: string[], styler: Styler): string {
  return [
    styler.border(BORDER),
    styler.title(title),
    styler.border(BORDER),
    ...optionLines.map((line) => styler.text(line)),
    styler.border(BORDER),
    styler.text("  Selecciona una opción: "),
  ].join("\n");
}

export function moveSelection(index: number, delta: number, length: number): number {
  if (length <= 0) return 0;
  const next = (index + delta) % length;
  return next < 0 ? next + length : next;
}

export function parseKeySequence(input: string): SelectKey | null {
  // Flechas: secuencias ANSI en terminal (↑ \x1b[A, ↓ \x1b[B) o teclas vim (k/j).
  if (input.includes("\x1b[A") || input.includes("\x1bOA") || input === "k") {
    return "up";
  }
  if (input.includes("\x1b[B") || input.includes("\x1bOB") || input === "j") {
    return "down";
  }
  if (input === "\r" || input === "\n") return "enter";
  if (input === "\x1b") return "escape";
  if (input === "\x03") return "cancel";
  return null;
}

export function renderRadioList(
  title: string,
  labels: string[],
  selectedIndex: number,
  styler: Styler,
): string {
  const lines = [styler.title(`  ${title}`), ""];
  labels.forEach((label, index) => {
    const marker = index === selectedIndex ? "(•)" : "( )";
    const line = `  ${marker} ${label}`;
    lines.push(index === selectedIndex ? styler.accent(line) : styler.text(line));
  });
  lines.push("", styler.muted("  ↑/↓ para mover · Enter para confirmar · Esc para cancelar"));
  return lines.join("\n");
}

export function renderNumberedList(
  title: string,
  labels: string[],
  selectedIndex: number,
  styler: Styler,
): string {
  const lines = [styler.title(`  ${title}`), ""];
  labels.forEach((label, index) => {
    const marker = index === selectedIndex ? "(•)" : "( )";
    const line = `  ${marker} ${index + 1}. ${label}`;
    lines.push(index === selectedIndex ? styler.accent(line) : styler.text(line));
  });
  return lines.join("\n");
}

/**
 * Selector tipo radio. Con terminal interactiva usa las flechas del teclado
 * en modo raw; sin terminal cae a una lista numerada por líneas.
 * Devuelve `null` si el usuario cancela (Esc, Ctrl+C, 0 o EOF).
 */
export async function selectOption<T>(args: SelectArgs<T>): Promise<T | null> {
  if (args.options.length === 0) return null;

  const initialIndex = moveSelection(args.initialIndex ?? 0, 0, args.options.length);

  if (!args.prompt.isInteractive) {
    return selectNumbered(args, initialIndex);
  }
  return selectRaw(args, initialIndex);
}

async function selectNumbered<T>(args: SelectArgs<T>, initialIndex: number): Promise<T | null> {
  const labels = args.options.map((option) => option.label);
  const { prompt } = args;

  while (true) {
    const styler = args.stylerForIndex?.(initialIndex) ?? args.styler;
    prompt.output.write(`${renderNumberedList(args.title, labels, initialIndex, styler)}\n`);

    const answer = await prompt.ask(
      `\n  Elige una opción (1-${args.options.length}, Enter confirma la marcada, 0 cancela): `,
    );
    if (answer === null) return null;
    if (answer === "") return args.options[initialIndex]?.value ?? null;

    const parsed = Number.parseInt(answer, 10);
    if (parsed === 0) return null;

    const chosen = args.options[parsed - 1];
    if (chosen !== undefined) return chosen.value;
  }
}

function selectRaw<T>(args: SelectArgs<T>, initialIndex: number): Promise<T | null> {
  const { prompt } = args;
  const { input, output } = prompt;
  const labels = args.options.map((option) => option.label);

  prompt.pause();
  const bufferedAtStart = prompt.bufferedCount;

  return new Promise<T | null>((resolve) => {
    let selected = initialIndex;
    let finished = false;

    function draw(): void {
      clearScreen(output);
      const styler = args.stylerForIndex?.(selected) ?? args.styler;
      const text = renderRadioList(args.title, labels, selected, styler);
      output.write(`${text.replace(/\n/g, "\r\n")}\r\n`);
    }

    function finish(value: T | null): void {
      if (finished) return;
      finished = true;

      input.removeListener("data", onKeyPress);
      setRawMode(input, false);
      output.write("\x1b[?25h"); // Muestra el cursor.
      prompt.resume();

      // readline también vio las teclas del modo raw (por ejemplo, el Enter
      // que confirma) y las guarda como líneas: se descartan para que no se
      // usen como respuestas de la siguiente pregunta.
      setImmediate(() => {
        prompt.discardBufferedLinesAfter(bufferedAtStart);
        resolve(value);
      });
    }

    function onKeyPress(chunk: Buffer | string): void {
      const key = parseKeySequence(chunk.toString());
      if (key === "up") {
        selected = moveSelection(selected, -1, labels.length);
        draw();
      } else if (key === "down") {
        selected = moveSelection(selected, 1, labels.length);
        draw();
      } else if (key === "enter") {
        finish(args.options[selected]?.value ?? null);
      } else if (key === "escape" || key === "cancel") {
        finish(null);
      }
    }

    setRawMode(input, true);
    output.write("\x1b[?25l"); // Oculta el cursor.
    input.on("data", onKeyPress);
    input.resume();
    draw();
  });
}

function setRawMode(input: NodeJS.ReadStream, enabled: boolean): void {
  if (typeof input.setRawMode === "function") {
    input.setRawMode(enabled);
  }
}
