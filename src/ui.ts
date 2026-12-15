import { createStyler, type Styler } from "./style.ts";
import { DEFAULT_THEME_ID, getTheme } from "./theme.ts";
import type {
  City,
  CitySearchResult,
  CurrentWeather,
  DailyForecastDay,
  Settings,
  TemperatureUnit,
} from "./types.ts";
import { weatherCodeDescription } from "./weatherCode.ts";

const MENU_WIDTH = 40;
const BORDER = "═".repeat(MENU_WIDTH);
const PLAIN_STYLER: Styler = createStyler(getTheme(DEFAULT_THEME_ID), false);

export function unitSymbol(unit: TemperatureUnit): string {
  return unit === "fahrenheit" ? "°F" : "°C";
}

/** Devuelve el menú completo, terminando en el prompt de selección sin salto de línea. */
export function renderMenu(
  cityCount: number,
  unit: TemperatureUnit,
  styler: Styler = PLAIN_STYLER,
): string {
  return renderBox(
    "         WEATHER CLI",
    [
      "  1. Clima de ciudad default",
      `  2. Clima de todas las ciudades (${cityCount})`,
      "  3. Buscar y agregar ciudad",
      "  4. Eliminar ciudad",
      "  5. Establecer ciudad default",
      "  6. Pronóstico de 7 días",
      `  8. Ajustes (${unitSymbol(unit)})`,
      "  9. Salir",
    ],
    styler,
  );
}

export function renderSettingsMenu(settings: Settings, styler: Styler = PLAIN_STYLER): string {
  return renderBox(
    "         AJUSTES",
    [
      `  1. Unidad de temperatura (${unitSymbol(settings.unit)})`,
      `  2. Tema del menú (${getTheme(settings.theme).name})`,
      "  3. Volver",
    ],
    styler,
  );
}

function renderBox(title: string, optionLines: string[], styler: Styler): string {
  return [
    styler.border(BORDER),
    styler.title(title),
    styler.border(BORDER),
    ...optionLines.map((line) => styler.text(line)),
    styler.border(BORDER),
    styler.text("  Selecciona una opción: "),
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

export function formatWeather(
  city: City,
  weather: CurrentWeather,
  styler: Styler = PLAIN_STYLER,
): string {
  const symbol = unitSymbol(weather.unit);
  return [
    styler.accent(`📍 ${formatCityLocation(city)}`),
    `${styler.muted("   Temperatura:")} ${formatNumber(weather.temperature)} ${symbol}  (sensación: ${formatNumber(weather.apparentTemperature)} ${symbol})`,
    `${styler.muted("   Viento:")} ${formatNumber(weather.windSpeed)} km/h   ${styler.muted("Humedad:")} ${formatNumber(weather.relativeHumidity)}%`,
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
    const max = `${formatNumber(day.temperatureMax)}${symbol}`.padStart(6);
    const min = `${formatNumber(day.temperatureMin)}${symbol}`.padStart(6);
    const rain = `${formatNumber(day.precipitationProbability)}%`.padStart(6);
    lines.push(
      `   ${formatDayLabel(day.date).padEnd(14)} ${max} ${min} ${rain}  ${weatherCodeDescription(day.weatherCode)}`,
    );
  }

  return lines.join("\n");
}

function formatDayLabel(date: string): string {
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

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
