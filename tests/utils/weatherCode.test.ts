import { describe, expect, test } from "bun:test";
import { weatherCodeDescription } from "../../src/utils/weatherCode.ts";

describe("weather codes", () => {
  test("traduce códigos WMO conocidos y desconoce el resto", () => {
    expect(weatherCodeDescription(0)).toBe("Despejado");
    expect(weatherCodeDescription(61)).toBe("Lluvia ligera");
    expect(weatherCodeDescription(95)).toBe("Tormenta eléctrica");
    expect(weatherCodeDescription(9999)).toBe("Condición desconocida");
  });
});
