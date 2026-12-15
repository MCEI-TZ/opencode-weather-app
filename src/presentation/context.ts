import { createStyler, getTheme, shouldUseColor, type Styler } from "../utils/colors.ts";
import { LinePrompt } from "./input.ts";
import { clearScreen } from "./screen.ts";

export interface AppContext {
  readonly prompt: LinePrompt;
  readonly colorEnabled: boolean;
  readonly styler: Styler;
  ask(question: string): Promise<string | null>;
  clear(): void;
  setTheme(themeId: string): void;
}

export function createAppContext(themeId: string): AppContext {
  const prompt = new LinePrompt();
  const colorEnabled = shouldUseColor();
  let styler = createStyler(getTheme(themeId), colorEnabled);

  return {
    prompt,
    colorEnabled,
    get styler() {
      return styler;
    },
    ask(question) {
      return prompt.ask(question);
    },
    clear() {
      clearScreen();
    },
    setTheme(id) {
      styler = createStyler(getTheme(id), colorEnabled);
    },
  };
}
