import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { setDefaultCity } from "../../src/actions/setDefaultCity.ts";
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

describe("setDefaultCity", () => {
  test("establece y guarda la ciudad default elegida", async () => {
    const store = makeStore({ cities: [ottawa, lima] });
    const captured = createContext(["2"]);

    try {
      await setDefaultCity(store, captured.context);

      expect(store.defaultCityId).toBe(lima.id);
      expect(loadStore().defaultCityId).toBe(lima.id);
      expect(captured.logs.join("\n")).toContain("Lima, Perú es ahora la ciudad default.");
    } finally {
      captured.restore();
    }
  });

  test("no cambia la default si se cancela", async () => {
    const store = makeStore({ cities: [ottawa, lima], defaultCityId: ottawa.id });
    const captured = createContext([""]);

    try {
      await setDefaultCity(store, captured.context);
      expect(store.defaultCityId).toBe(ottawa.id);
    } finally {
      captured.restore();
    }
  });
});
