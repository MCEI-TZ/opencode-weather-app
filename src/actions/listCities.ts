import type { AppContext } from "../presentation/context.ts";
import type { City } from "../types/City.ts";
import type { Store } from "../types/Store.ts";
import type { Styler } from "../utils/colors.ts";
import { formatCityLocation } from "../utils/format.ts";

/** Líneas numeradas con las ciudades guardadas y la marca de ciudad default. */
export function renderCityList(store: Store, styler: Styler): string[] {
  return store.cities.map((city, index) => {
    const marker = city.id === store.defaultCityId ? styler.muted("  (default)") : "";
    return `  ${index + 1}. ${formatCityLocation(city)}${marker}`;
  });
}

/** Lista todas las ciudades guardadas. */
export function listCities(store: Store, context: AppContext): void {
  const { styler } = context;
  if (store.cities.length === 0) {
    console.log(
      styler.warning("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return;
  }

  context.clear();
  console.log("");
  for (const line of renderCityList(store, styler)) {
    console.log(line);
  }
}

/** Muestra las ciudades numeradas y deja elegir una; `undefined` si cancela. */
export async function chooseCity(
  store: Store,
  question: string,
  context: AppContext,
): Promise<City | undefined> {
  const { styler } = context;
  if (store.cities.length === 0) {
    console.log(
      styler.warning("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return undefined;
  }

  context.clear();
  console.log("");
  for (const line of renderCityList(store, styler)) {
    console.log(line);
  }

  const answer = await context.ask(`\n  ${question} (Enter para cancelar): `);
  if (!answer) return undefined;

  const city = store.cities[Number.parseInt(answer, 10) - 1];
  if (!city) console.log(styler.warning("\n  Opción inválida."));
  return city;
}
