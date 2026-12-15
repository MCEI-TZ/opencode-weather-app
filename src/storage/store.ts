import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { Store } from "../types/Store.ts";
import { isRecord } from "../utils/parse.ts";
import { parseCities } from "./citiesStorage.ts";
import { createDefaultSettings, parseSettings } from "./settingsStorage.ts";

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
    settings: createDefaultSettings(),
  };
}

export function loadStore(options: StorageOptions = {}): Store {
  const path = options.path ?? getConfigPath();

  if (!existsSync(path)) {
    return createAndSaveDefaultStore(path);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    backupCorruptConfig(path, options);
    return createAndSaveDefaultStore(path);
  }

  const store = normalizeStore(raw);
  if (store === null) {
    options.onWarning?.(
      "El archivo de configuración no tiene un formato válido. Se usó una configuración vacía.",
    );
    return createDefaultStore();
  }

  return store;
}

function createAndSaveDefaultStore(path: string): Store {
  const store = createDefaultStore();
  saveStore(store, { path });
  return store;
}

function backupCorruptConfig(path: string, options: StorageOptions): void {
  const backupPath = `${path}.bak`;
  try {
    renameSync(path, backupPath);
    options.onWarning?.(
      `El archivo de configuración estaba dañado. Se guardó una copia en ${backupPath} y se creó uno nuevo.`,
    );
  } catch {
    options.onWarning?.("El archivo de configuración estaba dañado y no se pudo respaldar.");
  }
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

  const { cities, defaultCityId } = parseCities(raw);
  return {
    defaultCityId,
    cities,
    settings: parseSettings(raw.settings),
  };
}
