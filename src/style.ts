import type { Theme } from "./theme.ts";

const RESET = "\x1b[0m";

export interface Styler {
  readonly enabled: boolean;
  readonly theme: Theme;
  paint(text: string, hex: string): string;
  border(text: string): string;
  title(text: string): string;
  accent(text: string): string;
  text(text: string): string;
  muted(text: string): string;
  success(text: string): string;
  warning(text: string): string;
  error(text: string): string;
}

/**
 * Decide si se pueden emitir colores: nunca si `NO_COLOR` está definido o
 * si la terminal es `dumb`, y solo cuando la salida es una terminal real.
 */
export function shouldUseColor(output: { isTTY?: boolean } = process.stdout): boolean {
  if ("NO_COLOR" in process.env) return false;
  if (process.env.TERM === "dumb") return false;
  return output.isTTY === true;
}

export function createStyler(theme: Theme, enabled: boolean): Styler {
  const paint = (text: string, hex: string): string => {
    if (!enabled) return text;
    const rgb = hexToRgb(hex);
    if (rgb === null) return text;
    return `\x1b[38;2;${rgb.r};${rgb.g};${rgb.b}m${text}${RESET}`;
  };

  return {
    enabled,
    theme,
    paint,
    border: (text) => paint(text, theme.border),
    title: (text) => paint(text, theme.title),
    accent: (text) => paint(text, theme.accent),
    text: (text) => paint(text, theme.text),
    muted: (text) => paint(text, theme.muted),
    success: (text) => paint(text, theme.success),
    warning: (text) => paint(text, theme.warning),
    error: (text) => paint(text, theme.error),
  };
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}
