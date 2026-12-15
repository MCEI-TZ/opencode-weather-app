import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { AppContext } from "../../src/presentation/context.ts";
import type { LinePrompt } from "../../src/presentation/input.ts";
import type { City } from "../../src/types/City.ts";
import type { Store } from "../../src/types/Store.ts";
import { createStyler, getTheme, type Styler } from "../../src/utils/colors.ts";

const originalFetch = globalThis.fetch;
const originalXdgConfigHome = process.env.XDG_CONFIG_HOME;

export const ottawa: City = {
  id: "city-ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
  admin1: "Ontario",
};

export const lima: City = {
  id: "city-lima",
  name: "Lima",
  latitude: -12.0464,
  longitude: -77.0428,
  country: "Perú",
  admin1: "Lima",
};

export function makeStore(overrides: Partial<Store> = {}): Store {
  return {
    defaultCityId: null,
    cities: [],
    settings: { unit: "celsius", theme: "monokai" },
    ...overrides,
  };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function mockFetch(
  handler: (input: string | URL | Request) => Response | Promise<Response>,
): void {
  globalThis.fetch = (async (input: string | URL | Request) => handler(input)) as typeof fetch;
}

export function setupStorage(): void {
  process.env.XDG_CONFIG_HOME = mkdtempSync(join(tmpdir(), "weather-cli-actions-"));
}

export function restoreEnvironment(): void {
  globalThis.fetch = originalFetch;
  if (originalXdgConfigHome === undefined) delete process.env.XDG_CONFIG_HOME;
  else process.env.XDG_CONFIG_HOME = originalXdgConfigHome;
}

export interface CapturedContext {
  context: AppContext;
  logs: string[];
  questions: string[];
  output: string[];
  clears: string[];
  restore: () => void;
}

export function createContext(answers: Array<string | null> = []): CapturedContext {
  const logs: string[] = [];
  const questions: string[] = [];
  const output: string[] = [];
  const clears: string[] = [];
  const originalLog = console.log;
  console.log = (...args: unknown[]) => {
    logs.push(args.map((value) => String(value)).join(" "));
  };

  let answerIndex = 0;
  let styler: Styler = createStyler(getTheme("monokai"), false);

  const prompt = {
    isInteractive: false,
    output: {
      write(chunk: string | Uint8Array): boolean {
        output.push(typeof chunk === "string" ? chunk : Buffer.from(chunk).toString());
        return true;
      },
    },
    ask: async (question: string): Promise<string | null> => {
      questions.push(question);
      if (answerIndex >= answers.length) return null;
      return answers[answerIndex++] ?? null;
    },
    pause(): void {},
    resume(): void {},
    get bufferedCount(): number {
      return 0;
    },
    discardBufferedLinesAfter(): void {},
  } as unknown as LinePrompt;

  const context = {
    prompt,
    colorEnabled: false,
    get styler(): Styler {
      return styler;
    },
    ask(question: string): Promise<string | null> {
      return prompt.ask(question);
    },
    clear(): void {
      clears.push("clear");
    },
    setTheme(themeId: string): void {
      styler = createStyler(getTheme(themeId), false);
    },
  } as unknown as AppContext;

  return {
    context,
    logs,
    questions,
    output,
    clears,
    restore: () => {
      console.log = originalLog;
    },
  };
}
