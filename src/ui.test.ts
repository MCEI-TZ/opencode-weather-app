import { describe, expect, test } from "bun:test";
import type { City, CurrentWeather, DailyForecastDay } from "./types.ts";
import {
  formatCityLocation,
  formatDailyForecast,
  formatWeather,
  renderMenu,
  renderSettingsMenu,
  unitSymbol,
} from "./ui.ts";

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

describe("ui", () => {
  test("une nombre, región y país", () => {
    expect(formatCityLocation(ottawa)).toBe("Ottawa, Ontario, Canadá");
  });

  test("omite la región cuando repite el nombre de la ciudad", () => {
    expect(
      formatCityLocation({
        name: "Ciudad de México",
        latitude: 19.4326,
        longitude: -99.1332,
        admin1: "Ciudad de México",
        country: "México",
      }),
    ).toBe("Ciudad de México, México");
  });

  test("muestra la temperatura, la sensación, el viento y la humedad", () => {
    expect(formatWeather(ottawa, weather)).toBe(
      [
        "📍 Ottawa, Ontario, Canadá",
        "   Temperatura: 1.9 °C  (sensación: -1.9 °C)",
        "   Viento: 10.5 km/h   Humedad: 82%",
      ].join("\n"),
    );
  });

  test("usa el símbolo de la unidad configurada", () => {
    expect(unitSymbol("celsius")).toBe("°C");
    expect(unitSymbol("fahrenheit")).toBe("°F");
  });

  test("el menú refleja el número de ciudades y la unidad", () => {
    const menu = renderMenu(3, "fahrenheit");

    expect(menu).toContain("2. Clima de todas las ciudades (3)");
    expect(menu).toContain("6. Pronóstico de 7 días");
    expect(menu).toContain("8. Ajustes (°F)");
    expect(menu.endsWith("  Selecciona una opción: ")).toBe(true);
  });

  test("el menú de ajustes refleja la unidad y el tema", () => {
    const menu = renderSettingsMenu({ unit: "celsius", theme: "dracula" });

    expect(menu).toContain("AJUSTES");
    expect(menu).toContain("1. Unidad de temperatura (°C)");
    expect(menu).toContain("2. Tema del menú (Dracula)");
    expect(menu).toContain("3. Volver");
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
