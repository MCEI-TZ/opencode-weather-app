import { describe, expect, test } from "bun:test";
import { errorMessage } from "../../src/utils/errors.ts";

describe("errorMessage", () => {
  test("usa el mensaje de un Error", () => {
    expect(errorMessage(new Error("Fallo de red"))).toBe("Fallo de red");
  });

  test("usa un mensaje genérico para valores desconocidos", () => {
    expect(errorMessage("otro error")).toBe("Ocurrió un error inesperado.");
    expect(errorMessage(null)).toBe("Ocurrió un error inesperado.");
    expect(errorMessage({ message: "no es Error" })).toBe("Ocurrió un error inesperado.");
  });
});
