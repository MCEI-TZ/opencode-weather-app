import type { City } from "../types/City.ts";

export interface StoredCities {
  cities: City[];
  defaultCityId: string | null;
}

/** Valida y normaliza las ciudades guardadas y la ciudad por defecto. */
export function parseCities(raw: unknown): StoredCities {
  if (!isRecord(raw)) return { cities: [], defaultCityId: null };

  const cities = Array.isArray(raw.cities)
    ? raw.cities.map(toCity).filter((city): city is City => city !== null)
    : [];

  const defaultCityId =
    typeof raw.defaultCityId === "string" && cities.some((city) => city.id === raw.defaultCityId)
      ? raw.defaultCityId
      : null;

  return { cities, defaultCityId };
}

function toCity(value: unknown): City | null {
  if (!isRecord(value)) return null;

  const { id, name, latitude, longitude, country, admin1 } = value;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof name !== "string" || name.length === 0) return null;
  if (typeof latitude !== "number" || !Number.isFinite(latitude)) return null;
  if (typeof longitude !== "number" || !Number.isFinite(longitude)) return null;

  const city: City = { id, name, latitude, longitude };
  if (typeof country === "string" && country.length > 0) city.country = country;
  if (typeof admin1 === "string" && admin1.length > 0) city.admin1 = admin1;
  return city;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
