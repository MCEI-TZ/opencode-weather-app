import type { Settings } from "../types/Settings.ts";
import type { TemperatureUnit } from "../types/Weather.ts";
import { DEFAULT_THEME_ID, isValidThemeId } from "../utils/colors.ts";
import { isRecord } from "../utils/parse.ts";

export function createDefaultSettings(): Settings {
  return { unit: "celsius", theme: DEFAULT_THEME_ID };
}

/** Valida y normaliza la configuración y preferencias guardadas. */
export function parseSettings(value: unknown): Settings {
  const raw = isRecord(value) ? value : {};
  return { unit: toUnit(raw.unit), theme: toTheme(raw.theme) };
}

function toUnit(value: unknown): TemperatureUnit {
  return value === "fahrenheit" ? "fahrenheit" : "celsius";
}

function toTheme(value: unknown): string {
  return isValidThemeId(value) ? value : DEFAULT_THEME_ID;
}
