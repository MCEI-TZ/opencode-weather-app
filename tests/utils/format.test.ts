import { describe, expect, test } from "bun:test";
import type { City } from "../../src/types/City.ts";
import { formatCityLocation, unitSymbol } from "../../src/utils/format.ts";

const ottawa: City = {
  id: "city-ottawa",
  name: "Ottawa",
  latitude: 45.41117,
  longitude: -75.69812,
  country: "Canadá",
  admin1: "Ontario",
};

describe("format", () => {
  test("une nombre, región y país", () => {
    expect(formatCityLocation(ottawa)).toBe("Ottawa, Ontario, Canadá");
  });

  test("omite la región cuando repite el nombre de la ciudad", () => {
    expect(
      formatCityLocation({
        name: "Ciudad de México",
        latitude: 19.4326,
        longitude: -99.1332,
        admin1: "Ciudad de México",
        country: "México",
      }),
    ).toBe("Ciudad de México, México");
  });

  test("usa el símbolo de la unidad configurada", () => {
    expect(unitSymbol("celsius")).toBe("°C");
    expect(unitSymbol("fahrenheit")).toBe("°F");
  });
});
