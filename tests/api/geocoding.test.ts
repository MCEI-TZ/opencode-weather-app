import { afterEach, describe, expect, test } from "bun:test";
import { searchCities } from "../../src/api/geocoding.ts";

const originalFetch = globalThis.fetch;

function mockFetch(handler: (url: URL) => Response | Promise<Response>): URL[] {
  const requested: URL[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    requested.push(url);
    return handler(url);
  }) as typeof fetch;
  return requested;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("searchCities", () => {
  test("consulta el geocoding en español y normaliza los resultados", async () => {
    const requested = mockFetch(() =>
      jsonResponse({
        results: [
          {
            id: 6094817,
            name: "Ottawa",
            latitude: 45.41117,
            longitude: -75.69812,
            country: "Canadá",
            admin1: "Ontario",
          },
        ],
      }),
    );

    const results = await searchCities("  Ottawa  ");

    expect(results).toEqual([
      {
        name: "Ottawa",
        latitude: 45.41117,
        longitude: -75.69812,
        country: "Canadá",
        admin1: "Ontario",
      },
    ]);

    const url = requested[0];
    expect(url?.origin).toBe("https://geocoding-api.open-meteo.com");
    expect(url?.searchParams.get("name")).toBe("Ottawa");
    expect(url?.searchParams.get("count")).toBe("5");
    expect(url?.searchParams.get("language")).toBe("es");
    expect(url?.searchParams.get("format")).toBe("json");
  });

  test("devuelve una lista vacía cuando no hay coincidencias", async () => {
    mockFetch(() => jsonResponse({}));

    expect(await searchCities("ciudadinexistente123")).toEqual([]);
  });

  test("no consulta la API con un nombre vacío", async () => {
    const requested = mockFetch(() => jsonResponse({}));

    expect(await searchCities("   ")).toEqual([]);
    expect(requested).toHaveLength(0);
  });
});
