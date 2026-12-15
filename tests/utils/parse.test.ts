import { describe, expect, test } from "bun:test";
import { isRecord, readNumber, readNumberArray } from "../../src/utils/parse.ts";

describe("parse", () => {
  test("isRecord solo acepta objetos planos", () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord({ a: 1 })).toBe(true);
    expect(isRecord([])).toBe(false);
    expect(isRecord(null)).toBe(false);
    expect(isRecord("texto")).toBe(false);
    expect(isRecord(42)).toBe(false);
  });

  test("readNumber acepta números finitos y descarta el resto", () => {
    expect(readNumber(12.5)).toBe(12.5);
    expect(readNumber(0)).toBe(0);
    expect(readNumber(Number.NaN)).toBeNull();
    expect(readNumber(Number.POSITIVE_INFINITY)).toBeNull();
    expect(readNumber("12")).toBeNull();
    expect(readNumber(undefined)).toBeNull();
  });

  test("readNumberArray normaliza cada elemento y devuelve vacío si no es arreglo", () => {
    expect(readNumberArray([1, "2", Number.NaN, 4.5])).toEqual([1, null, null, 4.5]);
    expect(readNumberArray("no es arreglo")).toEqual([]);
    expect(readNumberArray(null)).toEqual([]);
  });
});
