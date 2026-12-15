import { afterEach, describe, expect, test } from "bun:test";
import { fetchJson, WeatherError } from "../../src/api/http.ts";

const originalFetch = globalThis.fetch;
const url = new URL("https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2");

function mockFetch(handler: (input: string | URL | Request) => Response | Promise<Response>): void {
  globalThis.fetch = (async (input: string | URL | Request) => handler(input)) as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("fetchJson", () => {
  test("devuelve el JSON cuando la respuesta es correcta", async () => {
    mockFetch(
      () =>
        new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );

    expect(await fetchJson(url, "consultar el clima")).toEqual({ ok: true });
  });

  test("convierte un timeout en un error legible", async () => {
    mockFetch(() => {
      throw new DOMException("La operación tardó demasiado", "TimeoutError");
    });

    await expect(fetchJson(url, "consultar el clima")).rejects.toThrow(
      "Se agotó el tiempo de espera al consultar el clima. Revisa tu conexión e inténtalo de nuevo.",
    );
  });

  test("convierte un fallo de red en un error legible", async () => {
    mockFetch(() => {
      throw new TypeError("Network request failed");
    });

    await expect(fetchJson(url, "buscar la ciudad")).rejects.toThrow(
      "No se pudo buscar la ciudad. Revisa tu conexión a internet.",
    );
  });

  test("informa del código HTTP cuando el servicio responde con error", async () => {
    mockFetch(() => new Response("error", { status: 503 }));

    await expect(fetchJson(url, "consultar el clima")).rejects.toThrow(
      "El servicio del clima respondió con un error (HTTP 503).",
    );
  });

  test("lanza WeatherError si el cuerpo no es JSON válido", async () => {
    mockFetch(() => new Response("no es json", { status: 200 }));

    const promise = fetchJson(url, "consultar el clima");

    await expect(promise).rejects.toBeInstanceOf(WeatherError);
    await expect(promise).rejects.toThrow(
      "El servicio del clima devolvió una respuesta que no se pudo interpretar.",
    );
  });
});
