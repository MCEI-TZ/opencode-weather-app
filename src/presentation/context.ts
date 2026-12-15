import { createStyler, getTheme, shouldUseColor, type Styler } from "../utils/colors.ts";
import { LinePrompt } from "./input.ts";
import { clearScreen } from "./screen.ts";

/** Recursos compartidos por las acciones: entrada, estilos y limpieza de pantalla. */
export class AppContext {
  readonly prompt = new LinePrompt();
  readonly colorEnabled = shouldUseColor();
  styler: Styler;

  constructor(themeId: string) {
    this.styler = createStyler(getTheme(themeId), this.colorEnabled);
  }

  ask(question: string): Promise<string | null> {
    return this.prompt.ask(question);
  }

  clear(): void {
    clearScreen();
  }

  setTheme(themeId: string): void {
    this.styler = createStyler(getTheme(themeId), this.colorEnabled);
  }
}
