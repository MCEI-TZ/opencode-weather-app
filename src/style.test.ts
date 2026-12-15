import { describe, expect, test } from "bun:test";
import { clearScreen } from "./screen.ts";
import { createStyler, hexToRgb, shouldUseColor } from "./style.ts";
import { getTheme, isValidThemeId, THEMES } from "./theme.ts";
import { weatherCodeDescription } from "./weatherCode.ts";

class FakeOutput {
  isTTY = true;
  written = "";
  write(chunk: string): boolean {
    this.written += chunk;
    return true;
  }
}

describe("theme", () => {
  test("registra 10 temas con ids únicos", () => {
    expect(THEMES).toHaveLength(10);
    expect(new Set(THEMES.map((theme) => theme.id)).size).toBe(10);
  });

  test("valida ids y usa Monokai como respaldo", () => {
    expect(isValidThemeId("dracula")).toBe(true);
    expect(isValidThemeId("tema-que-no-existe")).toBe(false);
    expect(isValidThemeId(42)).toBe(false);
    expect(getTheme("tema-que-no-existe").id).toBe("monokai");
  });

  test("todos los colores son hex válidos", () => {
    for (const theme of THEMES) {
      for (const color of [
        theme.border,
        theme.title,
        theme.accent,
        theme.text,
        theme.muted,
        theme.success,
        theme.warning,
        theme.error,
      ]) {
        expect(hexToRgb(color)).not.toBeNull();
      }
    }
  });
});

describe("styler", () => {
  test("con el color desactivado devuelve el texto intacto", () => {
    const styler = createStyler(getTheme("monokai"), false);
    expect(styler.accent("hola")).toBe("hola");
  });

  test("con el color activado emite secuencias truecolor", () => {
    const styler = createStyler(getTheme("monokai"), true);
    expect(styler.border("═")).toBe("\x1b[38;2;249;38;114m═\x1b[0m");
  });

  test("respeta NO_COLOR", () => {
    const previous = process.env.NO_COLOR;
    process.env.NO_COLOR = "1";
    try {
      expect(shouldUseColor({ isTTY: true })).toBe(false);
    } finally {
      if (previous === undefined) delete process.env.NO_COLOR;
      else process.env.NO_COLOR = previous;
    }
  });

  test("sin TTY no usa color", () => {
    expect(shouldUseColor({ isTTY: false })).toBe(false);
  });
});

describe("screen", () => {
  test("limpia la pantalla solo en una terminal", () => {
    const tty = new FakeOutput();
    clearScreen(tty as unknown as NodeJS.WritableStream);
    expect(tty.written).toBe("\x1b[2J\x1b[H");

    const pipe = new FakeOutput();
    pipe.isTTY = false;
    clearScreen(pipe as unknown as NodeJS.WritableStream);
    expect(pipe.written).toBe("");
  });
});

describe("weather codes", () => {
  test("traduce códigos WMO conocidos y desconoce el resto", () => {
    expect(weatherCodeDescription(0)).toBe("Despejado");
    expect(weatherCodeDescription(61)).toBe("Lluvia ligera");
    expect(weatherCodeDescription(95)).toBe("Tormenta eléctrica");
    expect(weatherCodeDescription(9999)).toBe("Condición desconocida");
  });
});
