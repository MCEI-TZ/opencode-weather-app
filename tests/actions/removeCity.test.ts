import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { removeCity } from "../../src/actions/removeCity.ts";
import { loadStore } from "../../src/storage/store.ts";
import {
  createContext,
  lima,
  makeStore,
  ottawa,
  restoreEnvironment,
  setupStorage,
} from "../helpers/actions.ts";

beforeEach(setupStorage);
afterEach(restoreEnvironment);

describe("removeCity", () => {
  test("elimina la ciudad y limpia la default si era la seleccionada", async () => {
    const store = makeStore({ cities: [ottawa, lima], defaultCityId: ottawa.id });
    const captured = createContext(["1"]);

    try {
      await removeCity(store, captured.context);

      expect(store.cities).toEqual([lima]);
      expect(store.defaultCityId).toBeNull();
      expect(loadStore().cities).toEqual([lima]);
      expect(captured.logs.join("\n")).toContain("Ottawa, Ontario, Canadá eliminada.");
      expect(captured.logs.join("\n")).toContain("ya no hay una ciudad default");
    } finally {
      captured.restore();
    }
  });

  test("conserva la default al eliminar otra ciudad", async () => {
    const store = makeStore({ cities: [ottawa, lima], defaultCityId: ottawa.id });
    const captured = createContext(["2"]);

    try {
      await removeCity(store, captured.context);

      expect(store.cities).toEqual([ottawa]);
      expect(store.defaultCityId).toBe(ottawa.id);
    } finally {
      captured.restore();
    }
  });

  test("no modifica la lista si se cancela", async () => {
    const store = makeStore({ cities: [ottawa] });
    const captured = createContext([""]);

    try {
      await removeCity(store, captured.context);
      expect(store.cities).toEqual([ottawa]);
    } finally {
      captured.restore();
    }
  });
});
