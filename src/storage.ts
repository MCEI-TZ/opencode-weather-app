import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { DEFAULT_THEME_ID, isValidThemeId } from "./theme.ts";
import type { City, Store, TemperatureUnit } from "./types.ts";

export interface StorageOptions {
  /** Ruta alternativa del archivo, útil para tests. */
  path?: string;
  /** Recibe avisos no fatales (por ejemplo, un JSON corrupto). */
  onWarning?: (message: string) => void;
}

/** `$XDG_CONFIG_HOME/weather-cli/config.json` o `~/.config/weather-cli/config.json`. */
export function getConfigPath(): string {
  const configHome = process.env.XDG_CONFIG_HOME?.trim() || join(homedir(), ".config");
  return join(configHome, "weather-cli", "config.json");
}

export function createDefaultStore(): Store {
  return {
    defaultCityId: null,
    cities: [],
    settings: { unit: "celsius", theme: DEFAULT_THEME_ID },
  };
}

export function loadStore(options: StorageOptions = {}): Store {
  const path = options.path ?? getConfigPath();

  if (!existsSync(path)) {
    const store = createDefaultStore();
    saveStore(store, { path });
    return store;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    const backupPath = `${path}.bak`;
    try {
      renameSync(path, backupPath);
      options.onWarning?.(
        `El archivo de configuración estaba dañado. Se guardó una copia en ${backupPath} y se creó uno nuevo.`,
      );
    } catch {
      options.onWarning?.("El archivo de configuración estaba dañado y no se pudo respaldar.");
    }
    const store = createDefaultStore();
    saveStore(store, { path });
    return store;
  }

  const store = normalizeStore(raw);
  if (store === null) {
    options.onWarning?.("El archivo de configuración no tiene un formato válido. Se usó una configuración vacía.");
    return createDefaultStore();
  }

  return store;
}

export function saveStore(store: Store, options: StorageOptions = {}): void {
  const path = options.path ?? getConfigPath();
  mkdirSync(dirname(path), { recursive: true });

  // Escritura atómica: un archivo temporal y luego un rename, para no dejar
  // el JSON a medias si el proceso se interrumpe.
  const tmpPath = `${path}.tmp`;
  writeFileSync(tmpPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
  renameSync(tmpPath, path);
}

function normalizeStore(raw: unknown): Store | null {
  if (!isRecord(raw)) return null;

  const cities = Array.isArray(raw.cities)
    ? raw.cities.map(toCity).filter((city): city is City => city !== null)
    : [];

  const defaultCityId =
    typeof raw.defaultCityId === "string" && cities.some((city) => city.id === raw.defaultCityId)
      ? raw.defaultCityId
      : null;

  const settings = isRecord(raw.settings) ? raw.settings : {};
  return {
    defaultCityId,
    cities,
    settings: { unit: toUnit(settings.unit), theme: toTheme(settings.theme) },
  };
}

function toCity(value: unknown): City | null {
  if (!isRecord(value)) return null;

  const { id, name, latitude, longitude, country, admin1 } = value;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof name !== "string" || name.length === 0) return null;
  if (typeof latitude !== "number" || !Number.isFinite(latitude)) return null;
  if (typeof longitude !== "number" || !Number.isFinite(longitude)) return null;

  const city: City = { id, name, latitude, longitude };
  if (typeof country === "string" && country.length > 0) city.country = country;
  if (typeof admin1 === "string" && admin1.length > 0) city.admin1 = admin1;
  return city;
}

function toUnit(value: unknown): TemperatureUnit {
  return value === "fahrenheit" ? "fahrenheit" : "celsius";
}

function toTheme(value: unknown): string {
  return isValidThemeId(value) ? value : DEFAULT_THEME_ID;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
