import type { City } from "../types/City.ts";
import type { CurrentWeather, DailyForecastDay, TemperatureUnit } from "../types/Weather.ts";
import { PLAIN_STYLER, type Styler } from "../utils/colors.ts";
import {
  formatCityLocation,
  formatDayLabel,
  formatNumber,
  unitSymbol,
} from "../utils/format.ts";
import { weatherCodeDescription } from "../utils/weatherCode.ts";

export function formatWeather(
  city: City,
  weather: CurrentWeather,
  styler: Styler = PLAIN_STYLER,
): string {
  const symbol = unitSymbol(weather.unit);
  const temperatureLine =
    `${styler.muted("   Temperatura:")} ${formatNumber(weather.temperature)} ${symbol}` +
    `  (sensación: ${formatNumber(weather.apparentTemperature)} ${symbol})`;
  const detailsLine =
    `${styler.muted("   Viento:")} ${formatNumber(weather.windSpeed)} km/h` +
    `   ${styler.muted("Humedad:")} ${formatNumber(weather.relativeHumidity)}%`;

  return [
    styler.accent(`📍 ${formatCityLocation(city)}`),
    temperatureLine,
    detailsLine,
  ].join("\n");
}

export function formatDailyForecast(
  city: City,
  days: DailyForecastDay[],
  unit: TemperatureUnit,
  styler: Styler = PLAIN_STYLER,
): string {
  const symbol = unitSymbol(unit);
  const lines = [
    styler.accent(`📍 ${formatCityLocation(city)}`),
    "",
    styler.muted("   Día               Máx      Mín   Lluvia  Condición"),
  ];

  for (const day of days) {
    lines.push(formatForecastRow(day, symbol));
  }

  return lines.join("\n");
}

function formatForecastRow(day: DailyForecastDay, symbol: string): string {
  const dayLabel = formatDayLabel(day.date).padEnd(14);
  const max = `${formatNumber(day.temperatureMax)}${symbol}`.padStart(6);
  const min = `${formatNumber(day.temperatureMin)}${symbol}`.padStart(6);
  const rain = `${formatNumber(day.precipitationProbability)}%`.padStart(6);
  const condition = weatherCodeDescription(day.weatherCode);

  return `   ${dayLabel} ${max} ${min} ${rain}  ${condition}`;
}
