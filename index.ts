import { addCity } from "./src/actions/addCity.ts";
import { showDailyForecast } from "./src/actions/getDailyForecast.ts";
import { showAllWeather, showDefaultWeather } from "./src/actions/getWeather.ts";
import { removeCity } from "./src/actions/removeCity.ts";
import { setDefaultCity } from "./src/actions/setDefaultCity.ts";
import { showSettings } from "./src/actions/settings.ts";
import { createAppContext, type AppContext } from "./src/presentation/context.ts";
import { renderMenu } from "./src/presentation/menu.ts";
import { loadStore } from "./src/storage/store.ts";
import type { Store } from "./src/types/Store.ts";
import { errorMessage } from "./src/utils/errors.ts";

type Action = "continue" | "exit";

async function main(): Promise<void> {
  const warnings: string[] = [];
  const store = loadStore({
    onWarning: (message) => warnings.push(message),
  });
  const context = createAppContext(store.settings.theme);

  context.prompt.onInterrupt(() => {
    console.log("\n\n  ¡Hasta luego!");
    process.exit(0);
  });

  let firstMenu = true;
  while (true) {
    context.clear();
    if (firstMenu) {
      for (const warning of warnings) {
        console.log(context.styler.warning(`\n  ⚠️  ${warning}`));
      }
      firstMenu = false;
    }

    const answer = await context.ask(
      renderMenu(store.cities.length, store.settings.unit, context.styler),
    );
    if (answer === null) {
      console.log(
        context.styler.warning(
          "\n  No se recibió ninguna entrada. Abre una terminal interactiva y vuelve a ejecutar el comando.",
        ),
      );
      context.prompt.close();
      return;
    }

    try {
      const action = await runAction(answer, store, context);
      if (action === "exit") break;
    } catch (error) {
      console.log(`\n  ${context.styler.error(`⚠️  ${errorMessage(error)}`)}`);
    }

    await context.ask(`\n  ${context.styler.muted("Presiona Enter para continuar...")}`);
  }

  context.prompt.close();
  console.log(`\n  ${context.styler.muted("¡Hasta luego!")}`);
}

async function runAction(option: string, store: Store, context: AppContext): Promise<Action> {
  switch (option) {
    case "1":
      await showDefaultWeather(store, context);
      return "continue";
    case "2":
      await showAllWeather(store, context);
      return "continue";
    case "3":
      await addCity(store, context);
      return "continue";
    case "4":
      await removeCity(store, context);
      return "continue";
    case "5":
      await setDefaultCity(store, context);
      return "continue";
    case "6":
      await showDailyForecast(store, context);
      return "continue";
    case "8":
      await showSettings(store, context);
      return "continue";
    case "9":
      return "exit";
    default:
      console.log(context.styler.warning("\n  Opción inválida. Elige una opción del menú."));
      return "continue";
  }
}

await main();
