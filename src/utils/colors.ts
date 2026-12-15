const RESET = "\x1b[0m";

export interface Theme {
  id: string;
  name: string;
  border: string;
  title: string;
  accent: string;
  text: string;
  muted: string;
  success: string;
  warning: string;
  error: string;
}

export const DEFAULT_THEME_ID = "monokai";

const MONOKAI: Theme = {
  id: "monokai",
  name: "Monokai",
  border: "#F92672",
  title: "#F8F8F2",
  accent: "#A6E22E",
  text: "#F8F8F2",
  muted: "#75715E",
  success: "#A6E22E",
  warning: "#FD971F",
  error: "#F92672",
};

export const THEMES: Theme[] = [
  MONOKAI,
  {
    id: "aura",
    name: "Aura",
    border: "#A277FF",
    title: "#EDE0FF",
    accent: "#FF80BF",
    text: "#E0D7FF",
    muted: "#8B85A3",
    success: "#80FFEA",
    warning: "#FFCA85",
    error: "#FF80BF",
  },
  {
    id: "night-owl",
    name: "Night Owl",
    border: "#7FDBCA",
    title: "#D6DEEB",
    accent: "#82AAFF",
    text: "#D6DEEB",
    muted: "#637777",
    success: "#7FDBCA",
    warning: "#ECC48D",
    error: "#EF5350",
  },
  {
    id: "dracula",
    name: "Dracula",
    border: "#BD93F9",
    title: "#F8F8F2",
    accent: "#FF79C6",
    text: "#F8F8F2",
    muted: "#6272A4",
    success: "#50FA7B",
    warning: "#F1FA8C",
    error: "#FF5555",
  },
  {
    id: "nord",
    name: "Nord",
    border: "#88C0D0",
    title: "#ECEFF4",
    accent: "#88C0D0",
    text: "#D8DEE9",
    muted: "#616E88",
    success: "#A3BE8C",
    warning: "#EBCB8B",
    error: "#BF616A",
  },
  {
    id: "gruvbox-dark",
    name: "Gruvbox Dark",
    border: "#FE8019",
    title: "#FBF1C7",
    accent: "#FE8019",
    text: "#EBDBB2",
    muted: "#928374",
    success: "#B8BB26",
    warning: "#FABD2F",
    error: "#FB4934",
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    border: "#7AA2F7",
    title: "#C0CAF5",
    accent: "#BB9AF7",
    text: "#C0CAF5",
    muted: "#565F89",
    success: "#9ECE6A",
    warning: "#E0AF68",
    error: "#F7768E",
  },
  {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    border: "#CBA6F7",
    title: "#CDD6F4",
    accent: "#89B4FA",
    text: "#CDD6F4",
    muted: "#6C7086",
    success: "#A6DA95",
    warning: "#F9E2AF",
    error: "#F38BA8",
  },
  {
    id: "solarized-dark",
    name: "Solarized Dark",
    border: "#268BD2",
    title: "#FDF6E3",
    accent: "#268BD2",
    text: "#839496",
    muted: "#586E75",
    success: "#859900",
    warning: "#B58900",
    error: "#DC322F",
  },
  {
    id: "one-dark",
    name: "One Dark",
    border: "#61AFEF",
    title: "#ABB2BF",
    accent: "#C678DD",
    text: "#ABB2BF",
    muted: "#5C6370",
    success: "#98C379",
    warning: "#E5C07B",
    error: "#E06C75",
  },
];

export function isValidThemeId(id: unknown): id is string {
  return typeof id === "string" && THEMES.some((theme) => theme.id === id);
}

/** Devuelve el tema indicado o el tema por defecto si no existe. */
export function getTheme(id: string): Theme {
  return THEMES.find((theme) => theme.id === id) ?? MONOKAI;
}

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

export const PLAIN_STYLER: Styler = createStyler(getTheme(DEFAULT_THEME_ID), false);
