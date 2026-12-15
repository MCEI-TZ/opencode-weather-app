import { REQUEST_TIMEOUT_MS } from "../utils/constants.ts";

/** Error con un mensaje pensado para mostrarse directamente al usuario. */
export class WeatherError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WeatherError";
  }
}

export async function fetchJson(url: URL, action: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new WeatherError(
        `Se agotó el tiempo de espera al ${action}. Revisa tu conexión e inténtalo de nuevo.`,
      );
    }
    throw new WeatherError(`No se pudo ${action}. Revisa tu conexión a internet.`);
  }

  if (!response.ok) {
    throw new WeatherError(`El servicio del clima respondió con un error (HTTP ${response.status}).`);
  }

  try {
    return await response.json();
  } catch {
    throw new WeatherError("El servicio del clima devolvió una respuesta que no se pudo interpretar.");
  }
}

export function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function readNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => readNumber(item) ?? Number.NaN);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
