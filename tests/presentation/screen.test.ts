import { describe, expect, test } from "bun:test";
import { clearScreen } from "../../src/presentation/screen.ts";

class FakeOutput {
  isTTY = true;
  written = "";
  write(chunk: string): boolean {
    this.written += chunk;
    return true;
  }
}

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
