import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  chooseCity,
  listCities,
  renderCityList,
} from "../../src/actions/listCities.ts";
import { createStyler, getTheme } from "../../src/utils/colors.ts";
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

describe("listCities y chooseCity", () => {
  test("renderCityList marca la ciudad default", () => {
    const styler = createStyler(getTheme("monokai"), false);
    const lines = renderCityList(makeStore({ cities: [ottawa, lima], defaultCityId: lima.id }), styler);

    expect(lines).toEqual([
      "  1. Ottawa, Ontario, Canadá",
      "  2. Lima, Perú  (default)",
    ]);
  });

  test("listCities avisa cuando no hay ciudades", () => {
    const captured = createContext();
    try {
      listCities(makeStore(), captured.context);
      expect(captured.logs.join("\n")).toContain("No tienes ciudades guardadas.");
    } finally {
      captured.restore();
    }
  });

  test("listCities muestra las ciudades guardadas", () => {
    const captured = createContext();
    try {
      listCities(makeStore({ cities: [ottawa, lima], defaultCityId: ottawa.id }), captured.context);

      expect(captured.clears).toHaveLength(1);
      expect(captured.logs).toContain("  1. Ottawa, Ontario, Canadá  (default)");
      expect(captured.logs).toContain("  2. Lima, Perú");
    } finally {
      captured.restore();
    }
  });

  test("chooseCity devuelve la ciudad elegida", async () => {
    const captured = createContext(["2"]);
    try {
      expect(await chooseCity(makeStore({ cities: [ottawa, lima] }), "¿Cuál?", captured.context)).toEqual(
        lima,
      );
    } finally {
      captured.restore();
    }
  });

  test("chooseCity devuelve undefined sin ciudades, al cancelar o con opción inválida", async () => {
    const empty = createContext();
    try {
      expect(await chooseCity(makeStore(), "¿Cuál?", empty.context)).toBeUndefined();
      expect(empty.logs.join("\n")).toContain("No tienes ciudades guardadas.");
    } finally {
      empty.restore();
    }

    const cancelled = createContext([""]);
    try {
      expect(await chooseCity(makeStore({ cities: [ottawa] }), "¿Cuál?", cancelled.context)).toBeUndefined();
      expect(cancelled.questions.some((question) => question.includes("¿Cuál?"))).toBe(true);
    } finally {
      cancelled.restore();
    }

    const invalid = createContext(["9"]);
    try {
      expect(await chooseCity(makeStore({ cities: [ottawa] }), "¿Cuál?", invalid.context)).toBeUndefined();
      expect(invalid.logs.join("\n")).toContain("Opción inválida.");
    } finally {
      invalid.restore();
    }
  });
});
