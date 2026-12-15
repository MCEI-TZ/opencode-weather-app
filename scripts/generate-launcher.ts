import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function buildDesktopEntry(binaryPath: string, workDir: string): string {
  return [
    "[Desktop Entry]",
    "Type=Application",
    "Version=1.0",
    "Name=Weather CLI",
    "Comment=Consulta el clima desde la terminal",
    `Exec="${binaryPath}"`,
    `Path=${workDir}`,
    "Terminal=true",
    "Icon=weather-clear",
    "Categories=Utility;",
    "StartupNotify=false",
    "",
  ].join("\n");
}

export function generateLauncher(rootDir: string = projectRoot()): string {
  const distDir = join(rootDir, "dist");
  mkdirSync(distDir, { recursive: true });

  const desktopPath = join(distDir, "weather-cli.desktop");
  writeFileSync(desktopPath, buildDesktopEntry(join(distDir, "weather"), rootDir), "utf8");
  chmodSync(desktopPath, 0o755);
  return desktopPath;
}

function projectRoot(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "..");
}

if (import.meta.main) {
  console.log(`Lanzador generado en ${generateLauncher()}`);
}
