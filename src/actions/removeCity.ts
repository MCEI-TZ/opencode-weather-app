import type { AppContext } from "../presentation/context.ts";
import { saveStore } from "../storage/store.ts";
import type { Store } from "../types/Store.ts";
import { formatCityLocation } from "../utils/format.ts";
import { chooseCity } from "./listCities.ts";

export async function removeCity(store: Store, context: AppContext): Promise<void> {
  const { styler } = context;
  const city = await chooseCity(store, "¿Qué ciudad quieres eliminar?", context);
  if (!city) return;

  store.cities = store.cities.filter((item) => item.id !== city.id);
  const wasDefault = store.defaultCityId === city.id;
  if (wasDefault) store.defaultCityId = null;

  saveStore(store);
  console.log(styler.success(`\n  ✅ ${formatCityLocation(city)} eliminada.`));
  if (wasDefault) {
    console.log(styler.warning("  Como era la ciudad default, ya no hay una ciudad default."));
  }
}
