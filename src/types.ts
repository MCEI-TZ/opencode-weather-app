export type TemperatureUnit = "celsius" | "fahrenheit";

export interface City {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}

export interface Settings {
  unit: TemperatureUnit;
  /** Id del tema del menú, ver `src/theme.ts`. */
  theme: string;
}

export interface Store {
  defaultCityId: string | null;
  cities: City[];
  settings: Settings;
}

export interface CurrentWeather {
  temperature: number;
  apparentTemperature: number;
  windSpeed: number;
  relativeHumidity: number;
  unit: TemperatureUnit;
}

export interface DailyForecastDay {
  /** Fecha ISO `YYYY-MM-DD` en la zona horaria de la ciudad. */
  date: string;
  temperatureMax: number;
  temperatureMin: number;
  precipitationProbability: number;
  weatherCode: number;
}

/** Resultado de la API de geocoding, antes de que el usuario lo elija. */
export interface CitySearchResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}
