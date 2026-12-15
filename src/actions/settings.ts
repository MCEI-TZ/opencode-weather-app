import type { AppContext } from "../presentation/context.ts";
import { renderSettingsMenu, selectOption } from "../presentation/menu.ts";
import { saveStore } from "../storage/store.ts";
import type { Store } from "../types/Store.ts";
import type { TemperatureUnit } from "../types/Weather.ts";
import { createStyler, DEFAULT_THEME_ID, getTheme, THEMES } from "../utils/colors.ts";
import { unitSymbol } from "../utils/format.ts";

export async function showSettings(store: Store, context: AppContext): Promise<void> {
  let notice: string | null = null;

  while (true) {
    context.clear();
    if (notice !== null) {
      console.log(notice);
      notice = null;
    }

    const answer = await context.ask(renderSettingsMenu(store.settings, context.styler));
    if (answer === null || answer === "3") return;

    if (answer === "1") {
      const unit = await pickUnit(store.settings.unit, context);
      if (unit !== null) {
        store.settings.unit = unit;
        saveStore(store);
        notice = context.styler.success(`\n  ✅ Unidad establecida en ${unitSymbol(unit)}.`);
      }
      continue;
    }

    if (answer === "2") {
      const themeId = await pickTheme(store.settings.theme, context);
      if (themeId !== null) {
        store.settings.theme = themeId;
        saveStore(store);
        context.setTheme(themeId);
        notice = context.styler.success(
          `\n  ✅ Tema establecido en ${getTheme(themeId).name}.`,
        );
      }
      continue;
    }

    console.log(context.styler.warning("\n  Opción inválida. Elige una opción del menú."));
    const pressed = await context.ask(
      `\n  ${context.styler.muted("Presiona Enter para continuar...")}`,
    );
    if (pressed === null) return;
  }
}

async function pickUnit(
  current: TemperatureUnit,
  context: AppContext,
): Promise<TemperatureUnit | null> {
  return selectOption<TemperatureUnit>({
    prompt: context.prompt,
    title: "Unidad de temperatura",
    options: [
      { label: `Celsius (${unitSymbol("celsius")})`, value: "celsius" },
      { label: `Fahrenheit (${unitSymbol("fahrenheit")})`, value: "fahrenheit" },
    ],
    initialIndex: current === "fahrenheit" ? 1 : 0,
    styler: context.styler,
  });
}

async function pickTheme(currentThemeId: string, context: AppContext): Promise<string | null> {
  const initialIndex = Math.max(
    0,
    THEMES.findIndex((theme) => theme.id === currentThemeId),
  );

  return selectOption<string>({
    prompt: context.prompt,
    title: "Tema del menú",
    options: THEMES.map((theme) => ({ label: theme.name, value: theme.id })),
    initialIndex,
    styler: context.styler,
    stylerForIndex: (index) =>
      createStyler(THEMES[index] ?? getTheme(DEFAULT_THEME_ID), context.colorEnabled),
  });
}
