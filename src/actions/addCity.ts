import { searchCities } from "../api/geocoding.ts";
import type { AppContext } from "../presentation/context.ts";
import { saveStore } from "../storage/store.ts";
import type { City, CitySearchResult } from "../types/City.ts";
import type { Store } from "../types/Store.ts";
import { formatCityLocation } from "../utils/format.ts";

export async function addCity(store: Store, context: AppContext): Promise<void> {
  const { styler } = context;
  const name = await context.ask("\n  Nombre de la ciudad: ");
  if (!name) {
    console.log(styler.warning("\n  Búsqueda cancelada."));
    return;
  }

  const results = await searchCities(name);
  if (results.length === 0) {
    console.log(styler.warning(`\n  No se encontró ninguna ciudad con el nombre "${name}".`));
    return;
  }

  context.clear();
  console.log(styler.title("\n  Resultados:"));
  results.forEach((result, index) => {
    console.log(`  ${index + 1}. ${formatCityLocation(result)}`);
  });

  const answer = await context.ask("\n  Elige una ciudad (Enter para cancelar): ");
  if (!answer) {
    console.log(styler.warning("\n  Búsqueda cancelada."));
    return;
  }

  const chosen = results[Number.parseInt(answer, 10) - 1];
  if (!chosen) {
    console.log(styler.warning("\n  Opción inválida."));
    return;
  }

  const duplicate = store.cities.find((city) => isSameCity(city, chosen));
  if (duplicate) {
    console.log(styler.warning(`\n  Ya tienes guardada ${formatCityLocation(duplicate)}.`));
    return;
  }

  const city: City = { id: crypto.randomUUID(), ...chosen };
  store.cities.push(city);
  saveStore(store);
  console.log(styler.success(`\n  ✅ ${formatCityLocation(city)} agregada.`));
}

function isSameCity(city: City, result: CitySearchResult): boolean {
  const sameName = city.name.trim().toLowerCase() === result.name.trim().toLowerCase();
  const sameLatitude = Math.abs(city.latitude - result.latitude) < 0.01;
  const sameLongitude = Math.abs(city.longitude - result.longitude) < 0.01;
  return sameName && sameLatitude && sameLongitude;
}
