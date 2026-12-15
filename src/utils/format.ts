import type { City, CitySearchResult } from "../types/City.ts";
import type { TemperatureUnit } from "../types/Weather.ts";

export function unitSymbol(unit: TemperatureUnit): string {
  return unit === "fahrenheit" ? "°F" : "°C";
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

export function formatDayLabel(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
    .format(parsed)
    .replace(/\./g, "")
    .replace(",", "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
