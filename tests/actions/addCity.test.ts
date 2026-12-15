import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { addCity } from "../../src/actions/addCity.ts";
import { loadStore } from "../../src/storage/store.ts";
import {
  createContext,
  jsonResponse,
  makeStore,
  mockFetch,
  ottawa,
  restoreEnvironment,
  setupStorage,
} from "../helpers/actions.ts";

beforeEach(setupStorage);
afterEach(restoreEnvironment);

describe("addCity", () => {
  test("busca, agrega la ciudad elegida y la guarda", async () => {
    mockFetch(() =>
      jsonResponse({
        results: [
          {
            name: "Ottawa",
            latitude: 45.41117,
            longitude: -75.69812,
            country: "Canadá",
            admin1: "Ontario",
          },
        ],
      }),
    );
    const store = makeStore();
    const captured = createContext(["Ottawa", "1"]);

    try {
      await addCity(store, captured.context);

      expect(store.cities).toHaveLength(1);
      expect(store.cities[0]).toMatchObject({
        name: "Ottawa",
        latitude: 45.41117,
        longitude: -75.69812,
      });
      expect(store.cities[0]?.id.length).toBeGreaterThan(0);
      expect(loadStore().cities).toEqual(store.cities);
      expect(captured.logs.join("\n")).toContain("Ottawa, Ontario, Canadá agregada.");
    } finally {
      captured.restore();
    }
  });

  test("evita agregar una ciudad duplicada", async () => {
    mockFetch(() =>
      jsonResponse({
        results: [
          {
            name: "Ottawa",
            latitude: 45.41117,
            longitude: -75.69812,
            country: "Canadá",
            admin1: "Ontario",
          },
        ],
      }),
    );
    const store = makeStore({ cities: [ottawa] });
    const captured = createContext(["Ottawa", "1"]);

    try {
      await addCity(store, captured.context);

      expect(store.cities).toEqual([ottawa]);
      expect(captured.logs.join("\n")).toContain("Ya tienes guardada Ottawa, Ontario, Canadá.");
    } finally {
      captured.restore();
    }
  });

  test("avisa cuando no hay coincidencias", async () => {
    mockFetch(() => jsonResponse({}));
    const store = makeStore();
    const captured = createContext(["Ciudad Inexistente"]);

    try {
      await addCity(store, captured.context);

      expect(store.cities).toEqual([]);
      expect(captured.logs.join("\n")).toContain(
        'No se encontró ninguna ciudad con el nombre "Ciudad Inexistente".',
      );
    } finally {
      captured.restore();
    }
  });

  test("cancela sin consultar la API si no se escribe un nombre", async () => {
    mockFetch(() => {
      throw new Error("No debería consultarse la API");
    });
    const store = makeStore();
    const captured = createContext([""]);

    try {
      await addCity(store, captured.context);

      expect(store.cities).toEqual([]);
      expect(captured.logs.join("\n")).toContain("Búsqueda cancelada.");
    } finally {
      captured.restore();
    }
  });

  test("cancela después de listar resultados", async () => {
    mockFetch(() =>
      jsonResponse({
        results: [{ name: "Ottawa", latitude: 45.41117, longitude: -75.69812 }],
      }),
    );
    const store = makeStore();
    const captured = createContext(["Ottawa", ""]);

    try {
      await addCity(store, captured.context);

      expect(store.cities).toEqual([]);
      expect(captured.logs.join("\n")).toContain("Búsqueda cancelada.");
    } finally {
      captured.restore();
    }
  });

  test("avisa cuando la opción elegida no existe", async () => {
    mockFetch(() =>
      jsonResponse({
        results: [{ name: "Ottawa", latitude: 45.41117, longitude: -75.69812 }],
      }),
    );
    const store = makeStore();
    const captured = createContext(["Ottawa", "7"]);

    try {
      await addCity(store, captured.context);

      expect(store.cities).toEqual([]);
      expect(captured.logs.join("\n")).toContain("Opción inválida.");
    } finally {
      captured.restore();
    }
  });
});
