import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const RELEASE_TARGETS = [
  "bun-linux-x64",
  "bun-linux-arm64",
  "bun-linux-x64-musl",
  "bun-linux-arm64-musl",
  "bun-darwin-x64",
  "bun-darwin-arm64",
  "bun-windows-x64",
] as const;

export type ReleaseTarget = (typeof RELEASE_TARGETS)[number];

export function outfileNameFor(target: ReleaseTarget): string {
  const platform = target.replace("bun-", "");
  return platform.startsWith("windows-") ? `weather-${platform}.exe` : `weather-${platform}`;
}

export async function buildReleaseBinaries(rootDir: string = projectRoot()): Promise<string[]> {
  const distDir = join(rootDir, "dist");
  mkdirSync(distDir, { recursive: true });

  const outputs: string[] = [];
  for (const target of RELEASE_TARGETS) {
    const outfile = join(distDir, outfileNameFor(target));
    const result = await Bun.build({
      entrypoints: [join(rootDir, "index.ts")],
      compile: { target, outfile },
    });
    if (!result.success) {
      const details = result.logs.map((log) => log.message).join("\n");
      throw new Error(`La compilación falló para ${target}:\n${details}`);
    }
    outputs.push(outfile);
  }
  return outputs;
}

function projectRoot(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)), "..");
}

if (import.meta.main) {
  const binaries = await buildReleaseBinaries();
  console.log(
    `Binarios de release generados en dist/:\n${binaries.map((binary) => `- ${binary}`).join("\n")}`,
  );
}
