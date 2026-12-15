import type { City, CitySearchResult } from "../types/City.ts";
import type { TemperatureUnit } from "../types/Weather.ts";

export function unitSymbol(unit: TemperatureUnit): string {
  return unit === "fahrenheit" ? "°F" : "°C";
}

/** "Ottawa, Ontario, Canadá", omitiendo partes repetidas o vacías. */
export function formatCityLocation(city: City | CitySearchResult): string {
  const name = city.name.trim();
  const admin1 = city.admin1?.trim();
  const country = city.country?.trim();

  const parts: string[] = [];
  if (name.length > 0) parts.push(name);
  if (admin1 && admin1 !== name) parts.push(admin1);
  if (country && country !== name && country !== admin1) parts.push(country);

  return parts.join(", ");
}

export function formatDayLabel(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  const label = new Intl.DateTimeFormat("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);

  // Quita puntos, comas y espacios extra que agrega el formato del locale.
  return label.replace(/\./g, "").replace(",", "").replace(/\s+/g, " ").trim();
}

export function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
