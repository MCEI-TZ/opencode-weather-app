import type { City } from "../types/City.ts";
import type { CurrentWeather, DailyForecastDay, TemperatureUnit } from "../types/Weather.ts";
import { CURRENT_FIELDS, DAILY_FIELDS, FORECAST_URL } from "../utils/constants.ts";
import { fetchJson, isRecord, readNumber, readNumberArray, WeatherError } from "./http.ts";

export async function fetchCurrentWeather(
  city: City,
  unit: TemperatureUnit,
): Promise<CurrentWeather> {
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

export async function fetchDailyForecast(
  city: City,
  unit: TemperatureUnit,
): Promise<DailyForecastDay[]> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", String(city.latitude));
  url.searchParams.set("longitude", String(city.longitude));
  url.searchParams.set("daily", DAILY_FIELDS);
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("temperature_unit", unit);

  const data = await fetchJson(url, "consultar el pronóstico");
  if (!isRecord(data) || !isRecord(data.daily)) {
    throw new WeatherError("El servicio del clima devolvió una respuesta inválida.");
  }

  const daily = data.daily;
  const dates = Array.isArray(daily.time) ? daily.time : [];
  const maxTemps = readNumberArray(daily.temperature_2m_max);
  const minTemps = readNumberArray(daily.temperature_2m_min);
  const precipProbabilities = readNumberArray(daily.precipitation_probability_max);
  const weatherCodes = readNumberArray(daily.weather_code);

  const days: DailyForecastDay[] = [];
  const length = Math.min(dates.length, maxTemps.length, minTemps.length);
  for (let index = 0; index < length; index += 1) {
    const date = dates[index];
    const temperatureMax = maxTemps[index];
    const temperatureMin = minTemps[index];
    if (typeof date !== "string" || date.length === 0) continue;
    if (temperatureMax === undefined || temperatureMin === undefined) continue;

    days.push({
      date,
      temperatureMax,
      temperatureMin,
      precipitationProbability: precipProbabilities[index] ?? 0,
      weatherCode: weatherCodes[index] ?? 0,
    });
  }

  if (days.length === 0) {
    throw new WeatherError("El servicio del clima no devolvió el pronóstico de 7 días.");
  }

  return days;
}
