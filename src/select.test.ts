import { describe, expect, test } from "bun:test";
import { PassThrough } from "node:stream";
import { LinePrompt } from "./prompt.ts";
import {
  moveSelection,
  parseKeySequence,
  renderNumberedList,
  renderRadioList,
  selectOption,
} from "./select.ts";
import { createStyler } from "./style.ts";
import { getTheme } from "./theme.ts";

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

function promptWithInput(input: string): LinePrompt {
  const inputStream = new PassThrough();
  const outputStream = new PassThrough();
  const prompt = new LinePrompt({ input: inputStream, output: outputStream });
  inputStream.write(input);
  return prompt;
}
