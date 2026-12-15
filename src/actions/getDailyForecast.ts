import { fetchDailyForecast } from "../api/weather.ts";
import type { AppContext } from "../presentation/context.ts";
import { formatDailyForecast } from "../presentation/output.ts";
import type { Store } from "../types/Store.ts";
import { chooseCity } from "./listCities.ts";

export async function showDailyForecast(store: Store, context: AppContext): Promise<void> {
  const city = await chooseCity(store, "¿De qué ciudad quieres el pronóstico de 7 días?", context);
  if (!city) return;

  const days = await fetchDailyForecast(city, store.settings.unit);
  context.clear();
  console.log(formatDailyForecast(city, days, store.settings.unit, context.styler));
}
