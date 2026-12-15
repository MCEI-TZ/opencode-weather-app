export type TemperatureUnit = "celsius" | "fahrenheit";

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
