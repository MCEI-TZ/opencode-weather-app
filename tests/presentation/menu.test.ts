import { describe, expect, test } from "bun:test";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { LinePrompt } from "../../src/presentation/input.ts";
import {
  moveSelection,
  parseKeySequence,
  renderMenu,
  renderNumberedList,
  renderRadioList,
  renderSettingsMenu,
  selectOption,
} from "../../src/presentation/menu.ts";
import { createStyler, getTheme } from "../../src/utils/colors.ts";

const plain = createStyler(getTheme("monokai"), false);

describe("moveSelection", () => {
  test("envuelve el índice al moverse más allá de los extremos", () => {
    expect(moveSelection(0, -1, 3)).toBe(2);
    expect(moveSelection(2, 1, 3)).toBe(0);
    expect(moveSelection(1, 5, 3)).toBe(0);
    expect(moveSelection(1, 1, 0)).toBe(0);
  });
});

describe("parseKeySequence", () => {
  test("reconoce flechas, Enter, Esc y Ctrl+C", () => {
    expect(parseKeySequence("\x1b[A")).toBe("up");
    expect(parseKeySequence("\x1b[B")).toBe("down");
    expect(parseKeySequence("\r")).toBe("enter");
    expect(parseKeySequence("\x1b")).toBe("escape");
    expect(parseKeySequence("\x03")).toBe("cancel");
    expect(parseKeySequence("x")).toBeNull();
  });
});

describe("renderizado de listas", () => {
  test("la lista radio marca la opción activa con (•)", () => {
    const output = renderRadioList("Unidad", ["Celsius (°C)", "Fahrenheit (°F)"], 1, plain);

    expect(output).toContain("( ) Celsius (°C)");
    expect(output).toContain("(•) Fahrenheit (°F)");
    expect(output).toContain("↑/↓");
  });

  test("la lista numerada combina marcador y número", () => {
    const output = renderNumberedList("Tema", ["Monokai", "Dracula"], 0, plain);

    expect(output).toContain("(•) 1. Monokai");
    expect(output).toContain("( ) 2. Dracula");
  });
});

describe("selectOption sin TTY", () => {
  test("Enter confirma la opción marcada y un número elige otra", async () => {
    const confirmPrompt = promptWithInput("\n");
    try {
      const confirmed = await selectOption({
        prompt: confirmPrompt,
        title: "Unidad de temperatura",
        options: [
          { label: "Celsius (°C)", value: "celsius" },
          { label: "Fahrenheit (°F)", value: "fahrenheit" },
        ],
        initialIndex: 1,
        styler: plain,
      });
      expect(confirmed).toBe("fahrenheit");
    } finally {
      confirmPrompt.close();
    }

    const pickPrompt = promptWithInput("1\n");
    try {
      const picked = await selectOption({
        prompt: pickPrompt,
        title: "Unidad de temperatura",
        options: [
          { label: "Celsius (°C)", value: "celsius" },
          { label: "Fahrenheit (°F)", value: "fahrenheit" },
        ],
        initialIndex: 1,
        styler: plain,
      });
      expect(picked).toBe("celsius");
    } finally {
      pickPrompt.close();
    }
  });

  test("0 cancela la selección", async () => {
    const prompt = promptWithInput("0\n");
    try {
      const result = await selectOption({
        prompt,
        title: "Unidad de temperatura",
        options: [{ label: "Celsius (°C)", value: "celsius" }],
        styler: plain,
      });
      expect(result).toBeNull();
    } finally {
      prompt.close();
    }
  });
});

describe("menús", () => {
  test("el menú refleja el número de ciudades y la unidad", () => {
    const menu = renderMenu(3, "fahrenheit");

    expect(menu).toContain("2. Clima de todas las ciudades (3)");
    expect(menu).toContain("6. Pronóstico de 7 días");
    expect(menu).toContain("8. Ajustes (°F)");
    expect(menu.endsWith("  Selecciona una opción: ")).toBe(true);
  });

  test("el menú de ajustes refleja la unidad y el tema", () => {
    const menu = renderSettingsMenu({ unit: "celsius", theme: "dracula" });

    expect(menu).toContain("AJUSTES");
    expect(menu).toContain("1. Unidad de temperatura (°C)");
    expect(menu).toContain("2. Tema del menú (Dracula)");
    expect(menu).toContain("3. Volver");
  });
});

function promptWithInput(input: string): LinePrompt {
  const inputStream = new PassThrough();
  const outputStream = new PassThrough();
  const prompt = new LinePrompt({ input: inputStream, output: outputStream });
  inputStream.write(input);
  return prompt;
}

class FakeInteractiveInput extends EventEmitter {
  rawMode = false;
  setRawMode(enabled: boolean): void {
    this.rawMode = enabled;
  }
  resume(): void {}
}

function createInteractivePrompt(): {
  prompt: LinePrompt;
  input: FakeInteractiveInput;
  written: string[];
} {
  const input = new FakeInteractiveInput();
  const written: string[] = [];
  const output = {
    isTTY: true,
    write(chunk: string | Uint8Array): boolean {
      written.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString());
      return true;
    },
  };

  const prompt = {
    isInteractive: true,
    input,
    output,
    pause(): void {},
    resume(): void {},
    bufferedCount: 0,
    discardBufferedLinesAfter(): void {},
  } as unknown as LinePrompt;

  return { prompt, input, written };
}

const options = [
  { label: "Celsius (°C)", value: "celsius" },
  { label: "Fahrenheit (°F)", value: "fahrenheit" },
];

describe("selectOption interactivo", () => {
  test("las flechas mueven la selección y Enter la confirma", async () => {
    const { prompt, input, written } = createInteractivePrompt();

    const resultPromise = selectOption({
      prompt,
      title: "Unidad de temperatura",
      options,
      styler: plain,
    });

    input.emit("data", Buffer.from("\x1b[B"));
    input.emit("data", Buffer.from("\r"));

    expect(await resultPromise).toBe("fahrenheit");
    expect(written.join("")).toContain("(•) Fahrenheit (°F)");
    expect(input.rawMode).toBe(false);
  });

  test("Esc y Ctrl+C cancelan la selección", async () => {
    for (const key of ["\x1b", "\x03"]) {
      const { prompt, input } = createInteractivePrompt();

      const resultPromise = selectOption({
        prompt,
        title: "Unidad de temperatura",
        options,
        styler: plain,
      });

      input.emit("data", Buffer.from(key));

      expect(await resultPromise).toBeNull();
      expect(input.rawMode).toBe(false);
    }
  });

  test("devuelve null si no hay opciones", async () => {
    const { prompt } = createInteractivePrompt();

    expect(await selectOption({ prompt, title: "Vacío", options: [], styler: plain })).toBeNull();
  });
});
