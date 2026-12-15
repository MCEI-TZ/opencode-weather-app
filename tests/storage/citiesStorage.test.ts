import { describe, expect, test } from "bun:test";
import { parseCities } from "../../src/storage/citiesStorage.ts";

const ottawa = {
  id: "city-ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
  admin1: "Ontario",
};

describe("parseCities", () => {
  test("devuelve una lista vacía si el valor no es un objeto", () => {
    expect(parseCities(null)).toEqual({ cities: [], defaultCityId: null });
    expect(parseCities("no es objeto")).toEqual({ cities: [], defaultCityId: null });
  });

  test("filtra ciudades inválidas y conserva las válidas", () => {
    const result = parseCities({
      cities: [
        ottawa,
        { id: "", name: "Sin id", latitude: 1, longitude: 2 },
        { id: "sin-nombre", latitude: 1, longitude: 2 },
        { id: "lat-invalida", name: "Rota", latitude: Number.NaN, longitude: 2 },
        { id: "lon-invalida", name: "Rota", latitude: 1, longitude: "2" },
        "no es ciudad",
      ],
      defaultCityId: ottawa.id,
    });

    expect(result).toEqual({ cities: [ottawa], defaultCityId: ottawa.id });
  });

  test("ignora campos opcionales vacíos o de tipo incorrecto", () => {
    const result = parseCities({
      cities: [
        {
          id: "city-basica",
          name: "Básica",
          latitude: 10,
          longitude: 20,
          country: "",
          admin1: 42,
        },
      ],
    });

    expect(result.cities).toEqual([
      { id: "city-basica", name: "Básica", latitude: 10, longitude: 20 },
    ]);
  });

  test("descarta una ciudad default que no existe en la lista", () => {
    expect(parseCities({ cities: [ottawa], defaultCityId: "no-existe" }).defaultCityId).toBeNull();
    expect(parseCities({ cities: [ottawa], defaultCityId: 123 }).defaultCityId).toBeNull();
  });

  test("devuelve lista vacía cuando cities no es un arreglo", () => {
    expect(parseCities({ cities: "roto", defaultCityId: ottawa.id })).toEqual({
      cities: [],
      defaultCityId: null,
    });
  });
});
