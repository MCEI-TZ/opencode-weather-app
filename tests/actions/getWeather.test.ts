import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { showAllWeather, showDefaultWeather } from "../../src/actions/getWeather.ts";
import {
  createContext,
  jsonResponse,
  lima,
  makeStore,
  mockFetch,
  ottawa,
  restoreEnvironment,
  setupStorage,
} from "../helpers/actions.ts";

beforeEach(setupStorage);
afterEach(restoreEnvironment);

describe("getWeather", () => {
  test("avisa cuando no hay ciudad default", async () => {
    const captured = createContext();
    try {
      await showDefaultWeather(makeStore(), captured.context);
      expect(captured.logs.join("\n")).toContain("No hay una ciudad default.");
    } finally {
      captured.restore();
    }
  });

  test("muestra el clima de la ciudad default", async () => {
    mockFetch(() =>
      jsonResponse({
        current: {
          temperature_2m: 18,
          apparent_temperature: 17.5,
          relative_humidity_2m: 70,
          wind_speed_10m: 8,
        },
      }),
    );
    const captured = createContext();

    try {
      await showDefaultWeather(
        makeStore({ cities: [ottawa], defaultCityId: ottawa.id }),
        captured.context,
      );

      const output = captured.logs.join("\n");
      expect(output).toContain("Ottawa, Ontario, Canadá");
      expect(output).toContain("18 °C");
      expect(output).toContain("Humedad: 70%");
    } finally {
      captured.restore();
    }
  });

  test("showAllWeather avisa cuando no hay ciudades", async () => {
    const captured = createContext();
    try {
      await showAllWeather(makeStore(), captured.context);
      expect(captured.logs.join("\n")).toContain("Usa la opción 3 para agregar una.");
    } finally {
      captured.restore();
    }
  });

  test("showAllWeather muestra las ciudades correctas aunque otra falle", async () => {
    mockFetch((input) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.searchParams.get("latitude") === String(ottawa.latitude)) {
        return jsonResponse({
          current: {
            temperature_2m: 2,
            apparent_temperature: 0,
            relative_humidity_2m: 80,
            wind_speed_10m: 5,
          },
        });
      }
      return jsonResponse({}, 500);
    });
    const captured = createContext();

    try {
      await showAllWeather(makeStore({ cities: [ottawa, lima] }), captured.context);

      const output = captured.logs.join("\n");
      expect(output).toContain("Ottawa, Ontario, Canadá");
      expect(output).toContain("Lima, Perú");
      expect(output).toContain("El servicio del clima respondió con un error (HTTP 500).");
    } finally {
      captured.restore();
    }
  });
});
