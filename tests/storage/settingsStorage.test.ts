import { describe, expect, test } from "bun:test";
import {
  createDefaultSettings,
  parseSettings,
} from "../../src/storage/settingsStorage.ts";

describe("settingsStorage", () => {
  test("crea la configuración por defecto", () => {
    expect(createDefaultSettings()).toEqual({ unit: "celsius", theme: "monokai" });
  });

  test("conserva una unidad y un tema válidos", () => {
    expect(parseSettings({ unit: "fahrenheit", theme: "dracula" })).toEqual({
      unit: "fahrenheit",
      theme: "dracula",
    });
  });

  test("usa valores por defecto si la configuración es inválida", () => {
    expect(parseSettings({ unit: "kelvin", theme: "inexistente" })).toEqual({
      unit: "celsius",
      theme: "monokai",
    });
    expect(parseSettings(null)).toEqual({ unit: "celsius", theme: "monokai" });
  });

  test("migra ajustes antiguos que no traen tema", () => {
    expect(parseSettings({ unit: "fahrenheit" })).toEqual({
      unit: "fahrenheit",
      theme: "monokai",
    });
  });
});
