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
      notice = await changeUnit(store, context);
      continue;
    }

    if (answer === "2") {
      notice = await changeTheme(store, context);
      continue;
    }

    console.log(context.styler.warning("\n  Opción inválida. Elige una opción del menú."));
    const pressed = await context.ask(
      `\n  ${context.styler.muted("Presiona Enter para continuar...")}`,
    );
    if (pressed === null) return;
  }
}

async function changeUnit(store: Store, context: AppContext): Promise<string | null> {
  const unit = await pickUnit(store.settings.unit, context);
  if (unit === null) return null;

  store.settings.unit = unit;
  saveStore(store);
  return context.styler.success(`\n  ✅ Unidad establecida en ${unitSymbol(unit)}.`);
}

async function changeTheme(store: Store, context: AppContext): Promise<string | null> {
  const themeId = await pickTheme(store.settings.theme, context);
  if (themeId === null) return null;

  store.settings.theme = themeId;
  saveStore(store);
  context.setTheme(themeId);
  return context.styler.success(`\n  ✅ Tema establecido en ${getTheme(themeId).name}.`);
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
    stylerForIndex: (index) => {
      const theme = THEMES[index] ?? getTheme(DEFAULT_THEME_ID);
      return createStyler(theme, context.colorEnabled);
    },
  });
}
