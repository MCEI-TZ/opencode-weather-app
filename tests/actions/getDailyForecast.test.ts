import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { showDailyForecast } from "../../src/actions/getDailyForecast.ts";
import {
  createContext,
  jsonResponse,
  makeStore,
  mockFetch,
  ottawa,
  restoreEnvironment,
  setupStorage,
} from "../helpers/actions.ts";

beforeEach(setupStorage);
afterEach(restoreEnvironment);

describe("showDailyForecast", () => {
  test("muestra el pronóstico de la ciudad elegida", async () => {
    mockFetch(() =>
      jsonResponse({
        daily: {
          time: ["2026-12-15"],
          temperature_2m_max: [18],
          temperature_2m_min: [7],
          precipitation_probability_max: [20],
          weather_code: [0],
        },
      }),
    );
    const captured = createContext(["1"]);

    try {
      await showDailyForecast(makeStore({ cities: [ottawa] }), captured.context);

      const output = captured.logs.join("\n");
      expect(output).toContain("Ottawa, Ontario, Canadá");
      expect(output).toContain("15 dic");
      expect(output).toContain("Despejado");
    } finally {
      captured.restore();
    }
  });

  test("no consulta la API si se cancela la selección", async () => {
    mockFetch(() => {
      throw new Error("No debería consultarse la API");
    });
    const captured = createContext([""]);

    try {
      await showDailyForecast(makeStore({ cities: [ottawa] }), captured.context);
      expect(captured.logs.join("\n")).not.toContain("Despejado");
    } finally {
      captured.restore();
    }
  });
});
