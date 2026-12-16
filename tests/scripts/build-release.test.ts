import { describe, expect, test } from "bun:test";
import { RELEASE_TARGETS, outfileNameFor } from "../../scripts/build-release.ts";

describe("build-release", () => {
  test("cubre Linux (glibc y musl), macOS y Windows", () => {
    expect(RELEASE_TARGETS).toContain("bun-linux-x64");
    expect(RELEASE_TARGETS).toContain("bun-linux-arm64");
    expect(RELEASE_TARGETS).toContain("bun-linux-x64-musl");
    expect(RELEASE_TARGETS).toContain("bun-linux-arm64-musl");
    expect(RELEASE_TARGETS).toContain("bun-darwin-x64");
    expect(RELEASE_TARGETS).toContain("bun-darwin-arm64");
    expect(RELEASE_TARGETS).toContain("bun-windows-x64");
  });

  test("nombra cada binario según su plataforma", () => {
    expect(outfileNameFor("bun-linux-x64")).toBe("weather-linux-x64");
    expect(outfileNameFor("bun-linux-arm64")).toBe("weather-linux-arm64");
    expect(outfileNameFor("bun-linux-x64-musl")).toBe("weather-linux-x64-musl");
    expect(outfileNameFor("bun-linux-arm64-musl")).toBe("weather-linux-arm64-musl");
    expect(outfileNameFor("bun-darwin-x64")).toBe("weather-darwin-x64");
    expect(outfileNameFor("bun-darwin-arm64")).toBe("weather-darwin-arm64");
  });

  test("el binario de Windows termina en .exe", () => {
    expect(outfileNameFor("bun-windows-x64")).toBe("weather-windows-x64.exe");
  });
});
