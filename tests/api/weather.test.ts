import { afterEach, describe, expect, test } from "bun:test";
import { WeatherError } from "../../src/api/http.ts";
import { fetchCurrentWeather, fetchDailyForecast } from "../../src/api/weather.ts";
import type { City } from "../../src/types/City.ts";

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

describe("fetchDailyForecast", () => {
  test("pide 7 días con zona horaria de la ciudad y mapea cada día", async () => {
    const requested = mockFetch(() =>
      jsonResponse({
        daily: {
          time: ["2026-12-15", "2026-12-16"],
          temperature_2m_max: [18.2, 17],
          temperature_2m_min: [7.1, 6],
          precipitation_probability_max: [20, 80],
          weather_code: [0, 61],
        },
      }),
    );

    const days = await fetchDailyForecast(ottawa, "celsius");

    expect(days).toEqual([
      {
        date: "2026-12-15",
        temperatureMax: 18.2,
        temperatureMin: 7.1,
        precipitationProbability: 20,
        weatherCode: 0,
      },
      {
        date: "2026-12-16",
        temperatureMax: 17,
        temperatureMin: 6,
        precipitationProbability: 80,
        weatherCode: 61,
      },
    ]);

    const url = requested[0];
    expect(url?.searchParams.get("daily")).toBe(
      "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
    );
    expect(url?.searchParams.get("forecast_days")).toBe("7");
    expect(url?.searchParams.get("timezone")).toBe("auto");
    expect(url?.searchParams.get("temperature_unit")).toBe("celsius");
  });

  test("lanza un error legible si la respuesta no trae el pronóstico", async () => {
    mockFetch(() => jsonResponse({ daily: {} }));

    await expect(fetchDailyForecast(ottawa, "celsius")).rejects.toBeInstanceOf(WeatherError);
  });
});
