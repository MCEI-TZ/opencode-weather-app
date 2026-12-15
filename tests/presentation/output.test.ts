import { describe, expect, test } from "bun:test";
import { formatDailyForecast, formatWeather } from "../../src/presentation/output.ts";
import type { City } from "../../src/types/City.ts";
import type { CurrentWeather, DailyForecastDay } from "../../src/types/Weather.ts";

const ottawa: City = {
  id: "city-ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
  admin1: "Ontario",
};

const weather: CurrentWeather = {
  temperature: 1.9,
  apparentTemperature: -1.9,
  windSpeed: 10.5,
  relativeHumidity: 82,
  unit: "celsius",
};

describe("output", () => {
  test("muestra la temperatura, la sensación, el viento y la humedad", () => {
    expect(formatWeather(ottawa, weather)).toBe(
      [
        "📍 Ottawa, Ontario, Canadá",
        "   Temperatura: 1.9 °C  (sensación: -1.9 °C)",
        "   Viento: 10.5 km/h   Humedad: 82%",
      ].join("\n"),
    );
  });

  test("el pronóstico diario incluye temperaturas, lluvia y condición", () => {
    const days: DailyForecastDay[] = [
      {
        date: "2026-12-15",
        temperatureMax: 18,
        temperatureMin: 7,
        precipitationProbability: 20,
        weatherCode: 0,
      },
      {
        date: "2026-12-16",
        temperatureMax: 16.5,
        temperatureMin: 6,
        precipitationProbability: 80,
        weatherCode: 61,
      },
    ];

    const output = formatDailyForecast(ottawa, days, "celsius");

    expect(output).toContain("Ottawa, Ontario, Canadá");
    expect(output).toContain("15 dic");
    expect(output).toContain("18°C");
    expect(output).toContain("7°C");
    expect(output).toContain("20%");
    expect(output).toContain("Despejado");
    expect(output).toContain("Lluvia ligera");
  });
});
