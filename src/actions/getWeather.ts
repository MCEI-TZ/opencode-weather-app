import { fetchCurrentWeather } from "../api/weather.ts";
import type { AppContext } from "../presentation/context.ts";
import { formatWeather } from "../presentation/output.ts";
import type { City } from "../types/City.ts";
import type { Store } from "../types/Store.ts";
import type { CurrentWeather, TemperatureUnit } from "../types/Weather.ts";
import { errorMessage } from "../utils/errors.ts";
import { formatCityLocation } from "../utils/format.ts";

type CityWeatherResult =
  | { city: City; ok: true; weather: CurrentWeather }
  | { city: City; ok: false; error: string };

export async function showDefaultWeather(store: Store, context: AppContext): Promise<void> {
  const { styler } = context;
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    console.log(styler.warning("\n  No hay una ciudad default. Usa la opción 5 para establecerla."));
    return;
  }

  const weather = await fetchCurrentWeather(city, store.settings.unit);
  context.clear();
  console.log(formatWeather(city, weather, styler));
}

export async function showAllWeather(store: Store, context: AppContext): Promise<void> {
  const { styler } = context;
  if (store.cities.length === 0) {
    console.log(
      styler.warning("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return;
  }

  // Cada ciudad se consulta por separado: si una falla, las demás se muestran igual.
  const results = await Promise.all(
    store.cities.map((city) => fetchCityWeather(city, store.settings.unit)),
  );

  context.clear();
  for (const result of results) {
    console.log("");
    if (!result.ok) {
      console.log(styler.accent(`📍 ${formatCityLocation(result.city)}`));
      console.log(styler.error(`   ⚠️  ${result.error}`));
    } else {
      console.log(formatWeather(result.city, result.weather, styler));
    }
  }
}

async function fetchCityWeather(
  city: City,
  unit: TemperatureUnit,
): Promise<CityWeatherResult> {
  try {
    const weather = await fetchCurrentWeather(city, unit);
    return { city, ok: true, weather };
  } catch (error) {
    return { city, ok: false, error: errorMessage(error) };
  }
}
