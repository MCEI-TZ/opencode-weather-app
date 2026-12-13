import { fetchCurrentWeather, searchCities } from "./src/api.ts";
import { LinePrompt } from "./src/prompt.ts";
import { loadStore, saveStore } from "./src/storage.ts";
import type { City, CitySearchResult, Store } from "./src/types.ts";
import { formatCityLocation, formatWeather, renderMenu, unitSymbol } from "./src/ui.ts";

type Action = "continue" | "exit";

const prompt = new LinePrompt();

prompt.onInterrupt(() => {
  console.log("\n\n  ¡Hasta luego!");
  process.exit(0);
});

/** Pregunta al usuario. Devuelve `null` si la entrada se cerró (EOF). */
function ask(question: string): Promise<string | null> {
  return prompt.ask(question);
}

async function main(): Promise<void> {
  const store = loadStore({
    onWarning: (message) => console.warn(`\n  ⚠️  ${message}`),
  });

  while (true) {
    console.log("");
    const answer = await ask(renderMenu(store.cities.length, store.settings.unit));
    if (answer === null) {
      console.log(
        "\n  No se recibió ninguna entrada. Abre una terminal interactiva y vuelve a ejecutar el comando.",
      );
      prompt.close();
      return;
    }

    try {
      const action = await runAction(answer, store);
      if (action === "exit") break;
    } catch (error) {
      console.log(`\n  ⚠️  ${errorMessage(error)}`);
    }

    await ask("\n  Presiona Enter para continuar...");
  }

  prompt.close();
  console.log("\n  ¡Hasta luego!");
}

async function runAction(option: string, store: Store): Promise<Action> {
  switch (option) {
    case "1":
      await showDefaultWeather(store);
      return "continue";
    case "2":
      await showAllWeather(store);
      return "continue";
    case "3":
      await addCity(store);
      return "continue";
    case "4":
      await removeCity(store);
      return "continue";
    case "5":
      await setDefaultCity(store);
      return "continue";
    case "8":
      setUnit(store);
      return "continue";
    case "9":
      return "exit";
    default:
      console.log("\n  Opción inválida. Elige una opción del menú.");
      return "continue";
  }
}

async function showDefaultWeather(store: Store): Promise<void> {
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    console.log("\n  No hay una ciudad default. Usa la opción 5 para establecerla.");
    return;
  }

  const weather = await fetchCurrentWeather(city, store.settings.unit);
  console.log(`\n${formatWeather(city, weather)}`);
}

async function showAllWeather(store: Store): Promise<void> {
  if (store.cities.length === 0) {
    console.log("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return;
  }

  // Cada ciudad se resuelve por separado: si una falla, las demás se muestran igual.
  const results = await Promise.all(
    store.cities.map(async (city) => {
      try {
        return { city, weather: await fetchCurrentWeather(city, store.settings.unit) };
      } catch (error) {
        return { city, error: errorMessage(error) };
      }
    }),
  );

  for (const result of results) {
    console.log("");
    if ("error" in result) {
      console.log(`📍 ${formatCityLocation(result.city)}`);
      console.log(`   ⚠️  ${result.error}`);
    } else {
      console.log(formatWeather(result.city, result.weather));
    }
  }
}

async function addCity(store: Store): Promise<void> {
  const name = await ask("\n  Nombre de la ciudad: ");
  if (!name) {
    console.log("\n  Búsqueda cancelada.");
    return;
  }

  const results = await searchCities(name);
  if (results.length === 0) {
    console.log(`\n  No se encontró ninguna ciudad con el nombre "${name}".`);
    return;
  }

  console.log("\n  Resultados:");
  results.forEach((result, index) => {
    console.log(`  ${index + 1}. ${formatCityLocation(result)}`);
  });

  const answer = await ask("\n  Elige una ciudad (Enter para cancelar): ");
  if (!answer) {
    console.log("\n  Búsqueda cancelada.");
    return;
  }

  const chosen = results[Number.parseInt(answer, 10) - 1];
  if (!chosen) {
    console.log("\n  Opción inválida.");
    return;
  }

  const duplicate = store.cities.find((city) => isSameCity(city, chosen));
  if (duplicate) {
    console.log(`\n  Ya tienes guardada ${formatCityLocation(duplicate)}.`);
    return;
  }

  const city: City = { id: crypto.randomUUID(), ...chosen };
  store.cities.push(city);
  saveStore(store);
  console.log(`\n  ✅ ${formatCityLocation(city)} agregada.`);
}

async function removeCity(store: Store): Promise<void> {
  const city = await chooseCity(store, "¿Qué ciudad quieres eliminar?");
  if (!city) return;

  store.cities = store.cities.filter((item) => item.id !== city.id);
  const wasDefault = store.defaultCityId === city.id;
  if (wasDefault) store.defaultCityId = null;

  saveStore(store);
  console.log(`\n  ✅ ${formatCityLocation(city)} eliminada.`);
  if (wasDefault) {
    console.log("  Como era la ciudad default, ya no hay una ciudad default.");
  }
}

async function setDefaultCity(store: Store): Promise<void> {
  const city = await chooseCity(store, "¿Qué ciudad quieres como default?");
  if (!city) return;

  store.defaultCityId = city.id;
  saveStore(store);
  console.log(`\n  ✅ ${formatCityLocation(city)} es ahora la ciudad default.`);
}

function setUnit(store: Store): void {
  store.settings.unit = store.settings.unit === "celsius" ? "fahrenheit" : "celsius";
  saveStore(store);
  console.log(`\n  ✅ Unidad establecida en ${unitSymbol(store.settings.unit)}.`);
}

/** Muestra las ciudades numeradas y deja elegir una; `undefined` si cancela. */
async function chooseCity(store: Store, question: string): Promise<City | undefined> {
  if (store.cities.length === 0) {
    console.log("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una.");
    return undefined;
  }

  console.log("");
  store.cities.forEach((city, index) => {
    const marker = city.id === store.defaultCityId ? "  (default)" : "";
    console.log(`  ${index + 1}. ${formatCityLocation(city)}${marker}`);
  });

  const answer = await ask(`\n  ${question} (Enter para cancelar): `);
  if (!answer) return undefined;

  const city = store.cities[Number.parseInt(answer, 10) - 1];
  if (!city) console.log("\n  Opción inválida.");
  return city;
}

function isSameCity(city: City, result: CitySearchResult): boolean {
  const sameName = city.name.trim().toLowerCase() === result.name.trim().toLowerCase();
  const sameLatitude = Math.abs(city.latitude - result.latitude) < 0.01;
  const sameLongitude = Math.abs(city.longitude - result.longitude) < 0.01;
  return sameName && sameLatitude && sameLongitude;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

await main();
