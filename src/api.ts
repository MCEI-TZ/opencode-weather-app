import type { City, CitySearchResult, CurrentWeather, TemperatureUnit } from "./types.ts";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const REQUEST_TIMEOUT_MS = 10_000;
const MAX_RESULTS = 5;

const CURRENT_FIELDS = [
  "temperature_2m",
  "apparent_temperature",
  "relative_humidity_2m",
  "wind_speed_10m",
].join(",");

/** Error con un mensaje pensado para mostrarse directamente al usuario. */
export class WeatherError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeatherError";
  }
}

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

export async function fetchCurrentWeather(city: City, unit: TemperatureUnit): Promise<CurrentWeather> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", String(city.latitude));
  url.searchParams.set("longitude", String(city.longitude));
  url.searchParams.set("current", CURRENT_FIELDS);
  url.searchParams.set("temperature_unit", unit);

  const data = await fetchJson(url, "consultar el clima");
  if (!isRecord(data) || !isRecord(data.current)) {
    throw new WeatherError("El servicio del clima devolvió una respuesta inválida.");
  }

  const current = data.current;
  const temperature = readNumber(current.temperature_2m);
  if (temperature === null) {
    throw new WeatherError("No se pudo leer la temperatura de la respuesta del clima.");
  }

  return {
    temperature,
    apparentTemperature: readNumber(current.apparent_temperature) ?? temperature,
    windSpeed: readNumber(current.wind_speed_10m) ?? 0,
    relativeHumidity: readNumber(current.relative_humidity_2m) ?? 0,
    unit,
  };
}

async function fetchJson(url: URL, action: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new WeatherError(`Se agotó el tiempo de espera al ${action}. Revisa tu conexión e inténtalo de nuevo.`);
    }
    throw new WeatherError(`No se pudo ${action}. Revisa tu conexión a internet.`);
  }

  if (!response.ok) {
    throw new WeatherError(`El servicio del clima respondió con un error (HTTP ${response.status}).`);
  }

  try {
    return await response.json();
  } catch {
    throw new WeatherError("El servicio del clima devolvió una respuesta que no se pudo interpretar.");
  }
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

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
