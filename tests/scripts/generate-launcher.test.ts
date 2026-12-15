import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDesktopEntry, generateLauncher } from "../../scripts/generate-launcher.ts";

describe("generate-launcher", () => {
  test("la entrada de escritorio abre el binario en una terminal", () => {
    const entry = buildDesktopEntry("/ruta/dist/weather", "/ruta");

    expect(entry).toContain("[Desktop Entry]");
    expect(entry).toContain('Exec="/ruta/dist/weather"');
    expect(entry).toContain("Path=/ruta");
    expect(entry).toContain("Terminal=true");
  });

  test("generateLauncher escribe un .desktop ejecutable en dist/", () => {
    const root = mkdtempSync(join(tmpdir(), "weather-cli-launcher-"));

    const path = generateLauncher(root);

    expect(path).toBe(join(root, "dist", "weather-cli.desktop"));
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).mode & 0o111).not.toBe(0);
    expect(readFileSync(path, "utf8")).toContain("Terminal=true");
  });
});
