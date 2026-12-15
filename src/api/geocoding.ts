import type { CitySearchResult } from "../types/City.ts";
import { GEOCODING_URL, MAX_RESULTS } from "../utils/constants.ts";
import { isRecord } from "../utils/parse.ts";
import { fetchJson, WeatherError } from "./http.ts";

export async function searchCities(name: string): Promise<CitySearchResult[]> {
  const query = name.trim();
  if (query.length === 0) return [];

  const url = new URL(GEOCODING_URL);
  url.searchParams.set("name", query);
  url.searchParams.set("count", String(MAX_RESULTS));
  url.searchParams.set("language", "es");
  url.searchParams.set("format", "json");

  const data = await fetchJson(url, "buscar la ciudad");
  if (!isRecord(data)) {
    throw new WeatherError("El servicio de búsqueda devolvió una respuesta inválida.");
  }

  const results = Array.isArray(data.results) ? data.results : [];
  return results
    .map(toSearchResult)
    .filter((result): result is CitySearchResult => result !== null)
    .slice(0, MAX_RESULTS);
}

function toSearchResult(value: unknown): CitySearchResult | null {
  if (!isRecord(value)) return null;

  const { name, latitude, longitude, country, admin1 } = value;
  if (typeof name !== "string" || name.length === 0) return null;
  if (typeof latitude !== "number" || !Number.isFinite(latitude)) return null;
  if (typeof longitude !== "number" || !Number.isFinite(longitude)) return null;

  const result: CitySearchResult = { name, latitude, longitude };
  if (typeof country === "string" && country.length > 0) result.country = country;
  if (typeof admin1 === "string" && admin1.length > 0) result.admin1 = admin1;
  return result;
}
