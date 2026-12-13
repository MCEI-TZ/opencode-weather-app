import { afterEach, describe, expect, test } from "bun:test";
import { WeatherError, fetchCurrentWeather, searchCities } from "./api.ts";
import type { City } from "./types.ts";

const originalFetch = globalThis.fetch;

function mockFetch(handler: (url: URL) => Response | Promise<Response>): URL[] {
  const requested: URL[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    requested.push(url);
    return handler(url);
  }) as typeof fetch;
  return requested;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

const ottawa: City = {
  id: "city-ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
  admin1: "Ontario",
};

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("searchCities", () => {
  test("consulta el geocoding en español y normaliza los resultados", async () => {
    const requested = mockFetch(() =>
      jsonResponse({
        results: [
          {
            id: 6094817,
            name: "Ottawa",
            latitude: 45.41117,
            longitude: -75.69812,
            country: "Canadá",
            admin1: "Ontario",
          },
        ],
      }),
    );

    const results = await searchCities("  Ottawa  ");

    expect(results).toEqual([
      { name: "Ottawa", latitude: 45.41117, longitude: -75.69812, country: "Canadá", admin1: "Ontario" },
    ]);

    const url = requested[0];
    expect(url?.origin).toBe("https://geocoding-api.open-meteo.com");
    expect(url?.searchParams.get("name")).toBe("Ottawa");
    expect(url?.searchParams.get("count")).toBe("5");
    expect(url?.searchParams.get("language")).toBe("es");
    expect(url?.searchParams.get("format")).toBe("json");
  });

  test("devuelve una lista vacía cuando no hay coincidencias", async () => {
    mockFetch(() => jsonResponse({}));

    expect(await searchCities("ciudadinexistente123")).toEqual([]);
  });

  test("no consulta la API con un nombre vacío", async () => {
    const requested = mockFetch(() => jsonResponse({}));

    expect(await searchCities("   ")).toEqual([]);
    expect(requested).toHaveLength(0);
  });
});

describe("fetchCurrentWeather", () => {
  test("pide los campos actuales y los mapea", async () => {
    const requested = mockFetch(() =>
      jsonResponse({
        current: {
          temperature_2m: 1.9,
          apparent_temperature: -1.9,
          relative_humidity_2m: 82,
          wind_speed_10m: 10.5,
        },
      }),
    );

    const weather = await fetchCurrentWeather(ottawa, "fahrenheit");

    expect(weather).toEqual({
      temperature: 1.9,
      apparentTemperature: -1.9,
      windSpeed: 10.5,
      relativeHumidity: 82,
      unit: "fahrenheit",
    });

    const url = requested[0];
    expect(url?.searchParams.get("latitude")).toBe("45.41117");
    expect(url?.searchParams.get("longitude")).toBe("-75.69812");
    expect(url?.searchParams.get("current")).toBe(
      "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m",
    );
    expect(url?.searchParams.get("temperature_unit")).toBe("fahrenheit");
  });

  test("lanza un error legible si la respuesta no trae temperatura", async () => {
    mockFetch(() => jsonResponse({ current: {} }));

    await expect(fetchCurrentWeather(ottawa, "celsius")).rejects.toBeInstanceOf(WeatherError);
  });

  test("lanza un error legible cuando la API responde con un fallo HTTP", async () => {
    mockFetch(() => jsonResponse({}, 500));

    await expect(fetchCurrentWeather(ottawa, "celsius")).rejects.toThrow(
      "El servicio del clima respondió con un error (HTTP 500).",
    );
  });
});
