import { describe, expect, test } from "bun:test";
import type { City, CurrentWeather } from "./types.ts";
import { formatCityLocation, formatWeather, renderMenu, unitSymbol } from "./ui.ts";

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
    expect(menu).toContain("8. Ajustes (°F)");
    expect(menu.endsWith("  Selecciona una opción: ")).toBe(true);
  });
});
