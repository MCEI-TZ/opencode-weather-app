import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { showSettings } from "../../src/actions/settings.ts";
import { loadStore } from "../../src/storage/store.ts";
import {
  createContext,
  makeStore,
  restoreEnvironment,
  setupStorage,
} from "../helpers/actions.ts";

beforeEach(setupStorage);
afterEach(restoreEnvironment);

describe("showSettings", () => {
  test("vuelve al menú principal con la opción 3", async () => {
    const store = makeStore();
    const captured = createContext(["3"]);

    try {
      await showSettings(store, captured.context);

      expect(captured.questions[0]).toContain("AJUSTES");
      expect(store.settings).toEqual({ unit: "celsius", theme: "monokai" });
    } finally {
      captured.restore();
    }
  });

  test("cambia la unidad de temperatura y la guarda", async () => {
    const store = makeStore();
    const captured = createContext(["1", "2", "3"]);

    try {
      await showSettings(store, captured.context);

      expect(store.settings.unit).toBe("fahrenheit");
      expect(loadStore().settings.unit).toBe("fahrenheit");
      expect(captured.logs.join("\n")).toContain("Unidad establecida en °F.");
    } finally {
      captured.restore();
    }
  });

  test("cambia el tema, lo guarda y actualiza el estilo activo", async () => {
    const store = makeStore();
    const captured = createContext(["2", "5", "3"]);

    try {
      await showSettings(store, captured.context);

      expect(store.settings.theme).toBe("nord");
      expect(loadStore().settings.theme).toBe("nord");
      expect(captured.context.styler.theme.id).toBe("nord");
      expect(captured.logs.join("\n")).toContain("Tema establecido en Nord.");
    } finally {
      captured.restore();
    }
  });

  test("mantiene la unidad si se cancela el selector", async () => {
    const store = makeStore();
    const captured = createContext(["1", "0", "3"]);

    try {
      await showSettings(store, captured.context);

      expect(store.settings.unit).toBe("celsius");
    } finally {
      captured.restore();
    }
  });

  test("avisa de una opción inválida y sigue en ajustes", async () => {
    const store = makeStore();
    const captured = createContext(["9", "", "3"]);

    try {
      await showSettings(store, captured.context);

      expect(captured.logs.join("\n")).toContain("Opción inválida. Elige una opción del menú.");
      expect(store.settings).toEqual({ unit: "celsius", theme: "monokai" });
    } finally {
      captured.restore();
    }
  });

  test("sale si la entrada se cierra", async () => {
    const store = makeStore();
    const captured = createContext([null]);

    try {
      await showSettings(store, captured.context);
      expect(store.settings).toEqual({ unit: "celsius", theme: "monokai" });
    } finally {
      captured.restore();
    }
  });
});
