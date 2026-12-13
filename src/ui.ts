import type { City, CitySearchResult, CurrentWeather, TemperatureUnit } from "./types.ts";

const MENU_WIDTH = 40;
const BORDER = "═".repeat(MENU_WIDTH);

export function unitSymbol(unit: TemperatureUnit): string {
  return unit === "fahrenheit" ? "°F" : "°C";
}

/** Devuelve el menú completo, terminando en el prompt de selección sin salto de línea. */
export function renderMenu(cityCount: number, unit: TemperatureUnit): string {
  return [
    BORDER,
    "         WEATHER CLI",
    BORDER,
    "  1. Clima de ciudad default",
    `  2. Clima de todas las ciudades (${cityCount})`,
    "  3. Buscar y agregar ciudad",
    "  4. Eliminar ciudad",
    "  5. Establecer ciudad default",
    `  8. Ajustes (${unitSymbol(unit)})`,
    "  9. Salir",
    BORDER,
    "  Selecciona una opción: ",
  ].join("\n");
}

/** "Ottawa, Ontario, Canadá", omitiendo partes repetidas o vacías. */
export function formatCityLocation(city: City | CitySearchResult): string {
  const parts: string[] = [];
  const name = city.name.trim();

  if (name.length > 0) parts.push(name);
  if (city.admin1 && city.admin1.trim() !== name) parts.push(city.admin1.trim());
  if (city.country && ![name, city.admin1?.trim()].includes(city.country.trim())) {
    parts.push(city.country.trim());
  }

  return parts.join(", ");
}

export function formatWeather(city: City, weather: CurrentWeather): string {
  const symbol = unitSymbol(weather.unit);
  return [
    `📍 ${formatCityLocation(city)}`,
    `   Temperatura: ${formatNumber(weather.temperature)} ${symbol}  (sensación: ${formatNumber(weather.apparentTemperature)} ${symbol})`,
    `   Viento: ${formatNumber(weather.windSpeed)} km/h   Humedad: ${formatNumber(weather.relativeHumidity)}%`,
  ].join("\n");
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
