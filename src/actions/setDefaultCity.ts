import type { AppContext } from "../presentation/context.ts";
import { saveStore } from "../storage/store.ts";
import type { Store } from "../types/Store.ts";
import { formatCityLocation } from "../utils/format.ts";
import { chooseCity } from "./listCities.ts";

export async function setDefaultCity(store: Store, context: AppContext): Promise<void> {
  const { styler } = context;
  const city = await chooseCity(store, "¿Qué ciudad quieres como default?", context);
  if (!city) return;

  store.defaultCityId = city.id;
  saveStore(store);
  console.log(styler.success(`\n  ✅ ${formatCityLocation(city)} es ahora la ciudad default.`));
}
