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

/** Resultado de la API de geocoding, antes de que el usuario lo elija. */
export interface CitySearchResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
}
