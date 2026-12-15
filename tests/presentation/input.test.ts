import { describe, expect, test } from "bun:test";
import { PassThrough } from "node:stream";
import { LinePrompt } from "../../src/presentation/input.ts";

function createPrompt(): {
  input: PassThrough;
  output: PassThrough;
  prompt: LinePrompt;
} {
  const input = new PassThrough();
  const output = new PassThrough();
  return { input, output, prompt: new LinePrompt({ input, output }) };
}

describe("LinePrompt", () => {
  test("pregunta y devuelve la línea sin espacios sobrantes", async () => {
    const { input, prompt } = createPrompt();
    const question = prompt.ask("Nombre: ");
    input.write("  Ottawa  \n");

    expect(await question).toBe("Ottawa");
    prompt.close();
  });

  test("guarda las líneas que llegan antes de preguntar", async () => {
    const { input, prompt } = createPrompt();
    input.write("primera\nsegunda\n");
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(prompt.bufferedCount).toBe(2);
    expect(await prompt.ask("1: ")).toBe("primera");
    expect(await prompt.ask("2: ")).toBe("segunda");
    prompt.close();
  });

  test("descarta líneas bufferizadas después del límite indicado", async () => {
    const { input, prompt } = createPrompt();
    input.write("uno\ndos\ntres\n");
    await new Promise((resolve) => setTimeout(resolve, 0));

    prompt.discardBufferedLinesAfter(1);

    expect(prompt.bufferedCount).toBe(1);
    expect(await prompt.ask("1: ")).toBe("uno");
    prompt.close();
  });

  test("devuelve null cuando la entrada se cierra", async () => {
    const { input, prompt } = createPrompt();
    const question = prompt.ask("Esperando: ");
    input.end();

    expect(await question).toBeNull();
    expect(await prompt.ask("Otra: ")).toBeNull();
    prompt.close();
  });

  test("expone si la entrada es interactiva", () => {
    const { input, output, prompt } = createPrompt();
    expect(prompt.isInteractive).toBe(false);

    (input as unknown as { isTTY: boolean }).isTTY = true;
    (output as unknown as { isTTY: boolean }).isTTY = true;

    expect(prompt.isInteractive).toBe(true);
    prompt.close();
  });

  test("pausa y reanuda el lector sin perder peticiones", async () => {
    const { input, prompt } = createPrompt();
    prompt.pause();
    prompt.resume();
    const question = prompt.ask("Listo: ");
    input.write("ok\n");

    expect(await question).toBe("ok");
    prompt.close();
  });
});
