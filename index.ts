import { fetchCurrentWeather, fetchDailyForecast, searchCities } from "./src/api.ts";
import { LinePrompt } from "./src/prompt.ts";
import { clearScreen } from "./src/screen.ts";
import { selectOption } from "./src/select.ts";
import { loadStore, saveStore } from "./src/storage.ts";
import { createStyler, shouldUseColor, type Styler } from "./src/style.ts";
import { DEFAULT_THEME_ID, getTheme, THEMES } from "./src/theme.ts";
import type { City, CitySearchResult, Store, TemperatureUnit } from "./src/types.ts";
import {
  formatCityLocation,
  formatDailyForecast,
  formatWeather,
  renderMenu,
  renderSettingsMenu,
  unitSymbol,
} from "./src/ui.ts";

type Action = "continue" | "exit";

const prompt = new LinePrompt();
const colorEnabled = shouldUseColor();
let styler: Styler = createStyler(getTheme(DEFAULT_THEME_ID), colorEnabled);

prompt.onInterrupt(() => {
  console.log("\n\n  ¡Hasta luego!");
  process.exit(0);
});

/** Pregunta al usuario. Devuelve `null` si la entrada se cerró (EOF). */
function ask(question: string): Promise<string | null> {
  return prompt.ask(question);
}

async function main(): Promise<void> {
  const warnings: string[] = [];
  const store = loadStore({
    onWarning: (message) => warnings.push(message),
  });
  styler = createStyler(getTheme(store.settings.theme), colorEnabled);

  let firstMenu = true;
  while (true) {
    clearScreen();
    if (firstMenu) {
      for (const warning of warnings) {
        console.log(styler.warning(`\n  ⚠️  ${warning}`));
      }
      firstMenu = false;
    }

    const answer = await ask(renderMenu(store.cities.length, store.settings.unit, styler));
    if (answer === null) {
      console.log(
        styler.warning(
          "\n  No se recibió ninguna entrada. Abre una terminal interactiva y vuelve a ejecutar el comando.",
        ),
      );
      prompt.close();
      return;
    }

    try {
      const action = await runAction(answer, store);
      if (action === "exit") break;
    } catch (error) {
      console.log(`\n  ${styler.error(`⚠️  ${errorMessage(error)}`)}`);
    }

    await ask(`\n  ${styler.muted("Presiona Enter para continuar...")}`);
  }

  prompt.close();
  console.log(`\n  ${styler.muted("¡Hasta luego!")}`);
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
    case "6":
      await showDailyForecast(store);
      return "continue";
    case "8":
      await showSettings(store);
      return "continue";
    case "9":
      return "exit";
    default:
      console.log(styler.warning("\n  Opción inválida. Elige una opción del menú."));
      return "continue";
  }
}

async function showDefaultWeather(store: Store): Promise<void> {
  const city = store.cities.find((item) => item.id === store.defaultCityId);
  if (!city) {
    console.log(styler.warning("\n  No hay una ciudad default. Usa la opción 5 para establecerla."));
    return;
  }

  const weather = await fetchCurrentWeather(city, store.settings.unit);
  clearScreen();
  console.log(formatWeather(city, weather, styler));
}

async function showAllWeather(store: Store): Promise<void> {
  if (store.cities.length === 0) {
    console.log(
      styler.warning("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una."),
    );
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

  clearScreen();
  for (const result of results) {
    console.log("");
    if ("error" in result) {
      console.log(styler.accent(`📍 ${formatCityLocation(result.city)}`));
      console.log(styler.error(`   ⚠️  ${result.error}`));
    } else {
      console.log(formatWeather(result.city, result.weather, styler));
    }
  }
}

async function showDailyForecast(store: Store): Promise<void> {
  const city = await chooseCity(store, "¿De qué ciudad quieres el pronóstico de 7 días?");
  if (!city) return;

  const days = await fetchDailyForecast(city, store.settings.unit);
  clearScreen();
  console.log(formatDailyForecast(city, days, store.settings.unit, styler));
}

async function addCity(store: Store): Promise<void> {
  const name = await ask("\n  Nombre de la ciudad: ");
  if (!name) {
    console.log(styler.warning("\n  Búsqueda cancelada."));
    return;
  }

  const results = await searchCities(name);
  if (results.length === 0) {
    console.log(styler.warning(`\n  No se encontró ninguna ciudad con el nombre "${name}".`));
    return;
  }

  clearScreen();
  console.log(styler.title("\n  Resultados:"));
  results.forEach((result, index) => {
    console.log(`  ${index + 1}. ${formatCityLocation(result)}`);
  });

  const answer = await ask("\n  Elige una ciudad (Enter para cancelar): ");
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

async function removeCity(store: Store): Promise<void> {
  const city = await chooseCity(store, "¿Qué ciudad quieres eliminar?");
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

async function setDefaultCity(store: Store): Promise<void> {
  const city = await chooseCity(store, "¿Qué ciudad quieres como default?");
  if (!city) return;

  store.defaultCityId = city.id;
  saveStore(store);
  console.log(styler.success(`\n  ✅ ${formatCityLocation(city)} es ahora la ciudad default.`));
}

async function showSettings(store: Store): Promise<void> {
  let notice: string | null = null;

  while (true) {
    clearScreen();
    if (notice !== null) {
      console.log(notice);
      notice = null;
    }

    const answer = await ask(renderSettingsMenu(store.settings, styler));
    if (answer === null || answer === "3") return;

    if (answer === "1") {
      const unit = await pickUnit(store.settings.unit);
      if (unit !== null) {
        store.settings.unit = unit;
        saveStore(store);
        notice = styler.success(`\n  ✅ Unidad establecida en ${unitSymbol(unit)}.`);
      }
      continue;
    }

    if (answer === "2") {
      const themeId = await pickTheme(store.settings.theme);
      if (themeId !== null) {
        store.settings.theme = themeId;
        saveStore(store);
        styler = createStyler(getTheme(themeId), colorEnabled);
        notice = styler.success(`\n  ✅ Tema establecido en ${getTheme(themeId).name}.`);
      }
      continue;
    }

    console.log(styler.warning("\n  Opción inválida. Elige una opción del menú."));
    const pressed = await ask(`\n  ${styler.muted("Presiona Enter para continuar...")}`);
    if (pressed === null) return;
  }
}

async function pickUnit(current: TemperatureUnit): Promise<TemperatureUnit | null> {
  return selectOption<TemperatureUnit>({
    prompt,
    title: "Unidad de temperatura",
    options: [
      { label: `Celsius (${unitSymbol("celsius")})`, value: "celsius" },
      { label: `Fahrenheit (${unitSymbol("fahrenheit")})`, value: "fahrenheit" },
    ],
    initialIndex: current === "fahrenheit" ? 1 : 0,
    styler,
  });
}

async function pickTheme(currentThemeId: string): Promise<string | null> {
  const initialIndex = Math.max(
    0,
    THEMES.findIndex((theme) => theme.id === currentThemeId),
  );

  return selectOption<string>({
    prompt,
    title: "Tema del menú",
    options: THEMES.map((theme) => ({ label: theme.name, value: theme.id })),
    initialIndex,
    styler,
    stylerForIndex: (index) =>
      createStyler(THEMES[index] ?? getTheme(DEFAULT_THEME_ID), colorEnabled),
  });
}

/** Muestra las ciudades numeradas y deja elegir una; `undefined` si cancela. */
async function chooseCity(store: Store, question: string): Promise<City | undefined> {
  if (store.cities.length === 0) {
    console.log(
      styler.warning("\n  No tienes ciudades guardadas. Usa la opción 3 para agregar una."),
    );
    return undefined;
  }

  clearScreen();
  console.log("");
  store.cities.forEach((city, index) => {
    const marker = city.id === store.defaultCityId ? styler.muted("  (default)") : "";
    console.log(`  ${index + 1}. ${formatCityLocation(city)}${marker}`);
  });

  const answer = await ask(`\n  ${question} (Enter para cancelar): `);
  if (!answer) return undefined;

  const city = store.cities[Number.parseInt(answer, 10) - 1];
  if (!city) console.log(styler.warning("\n  Opción inválida."));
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
