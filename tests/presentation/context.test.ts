import { describe, expect, test } from "bun:test";
import { AppContext } from "../../src/presentation/context.ts";

describe("AppContext", () => {
  test("inicia con el tema indicado y permite cambiarlo", () => {
    const context = new AppContext("dracula");
    try {
      expect(context.styler.theme.id).toBe("dracula");

      context.setTheme("nord");

      expect(context.styler.theme.id).toBe("nord");
      expect(context.styler.enabled).toBe(context.colorEnabled);
    } finally {
      context.prompt.close();
    }
  });

  test("un tema inexistente usa Monokai como respaldo", () => {
    const context = new AppContext("tema-inexistente");
    try {
      expect(context.styler.theme.id).toBe("monokai");
    } finally {
      context.prompt.close();
    }
  });

  test("ask delega en el prompt interno", async () => {
    const context = new AppContext("monokai");
    try {
      const originalAsk = context.prompt.ask;
      context.prompt.ask = async () => "respuesta";

      expect(await context.ask("¿?")).toBe("respuesta");
      context.prompt.ask = originalAsk;
    } finally {
      context.prompt.close();
    }
  });
});
