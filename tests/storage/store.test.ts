import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDefaultStore, getConfigPath, loadStore, saveStore } from "../../src/storage/store.ts";
import type { Store } from "../../src/types/Store.ts";

function temporaryConfigPath(): string {
  const directory = mkdtempSync(join(tmpdir(), "weather-cli-test-"));
  return join(directory, "weather-cli", "config.json");
}

const ottawa = {
  id: "city-ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
  admin1: "Ontario",
};

describe("storage", () => {
  test("crea la configuración por defecto cuando el archivo no existe", () => {
    const path = temporaryConfigPath();

    const store = loadStore({ path });

    expect(store).toEqual(createDefaultStore());
    expect(existsSync(path)).toBe(true);
    expect(JSON.parse(readFileSync(path, "utf8"))).toEqual(createDefaultStore());
  });

  test("guarda y vuelve a cargar las ciudades y los ajustes", () => {
    const path = temporaryConfigPath();
    const store: Store = {
      defaultCityId: ottawa.id,
      cities: [ottawa],
      settings: { unit: "fahrenheit", theme: "dracula" },
    };

    saveStore(store, { path });

    expect(loadStore({ path })).toEqual(store);
  });

  test("respalda y regenera la configuración cuando el JSON está dañado", () => {
    const path = temporaryConfigPath();
    saveStore(createDefaultStore(), { path });
    writeFileSync(path, "{ esto no es json", "utf8");
    const warnings: string[] = [];

    const store = loadStore({ path, onWarning: (message) => warnings.push(message) });

    expect(store).toEqual(createDefaultStore());
    expect(existsSync(`${path}.bak`)).toBe(true);
    expect(warnings).toHaveLength(1);
  });

  test("descarta ciudades inválidas y una ciudad default inexistente", () => {
    const path = temporaryConfigPath();
    saveStore(createDefaultStore(), { path });
    writeFileSync(
      path,
      JSON.stringify({
        defaultCityId: "no-existe",
        cities: [ottawa, { id: "sin-coordenadas", name: "Rota" }],
        settings: { unit: "kelvin" },
      }),
      "utf8",
    );

    const store = loadStore({ path });

    expect(store.cities).toEqual([ottawa]);
    expect(store.defaultCityId).toBeNull();
    expect(store.settings.unit).toBe("celsius");
    expect(store.settings.theme).toBe("monokai");
  });

  test("migra configuraciones antiguas sin tema", () => {
    const path = temporaryConfigPath();
    saveStore(createDefaultStore(), { path });
    writeFileSync(
      path,
      JSON.stringify({
        defaultCityId: ottawa.id,
        cities: [ottawa],
        settings: { unit: "fahrenheit" },
      }),
      "utf8",
    );

    const store = loadStore({ path });

    expect(store.settings).toEqual({ unit: "fahrenheit", theme: "monokai" });
  });

  test("respeta XDG_CONFIG_HOME al resolver la ruta", () => {
    const previous = process.env.XDG_CONFIG_HOME;
    process.env.XDG_CONFIG_HOME = "/tmp/weather-cli-xdg";

    try {
      expect(getConfigPath()).toBe("/tmp/weather-cli-xdg/weather-cli/config.json");
    } finally {
      if (previous === undefined) delete process.env.XDG_CONFIG_HOME;
      else process.env.XDG_CONFIG_HOME = previous;
    }
  });
});
