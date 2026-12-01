import { describe, expect, it } from "vitest";
import { CATEGORY_SLUGS, isCategorySlug } from "./categories";

describe("isCategorySlug", () => {
  it("acepta todos los slugs válidos", () => {
    for (const slug of CATEGORY_SLUGS) {
      expect(isCategorySlug(slug)).toBe(true);
    }
  });

  it("rechaza valores inválidos", () => {
    for (const value of ["", "botones", "Hilos", "HILOS", " hilos", "constructor"]) {
      expect(isCategorySlug(value)).toBe(false);
    }
  });

  it("rechaza la versión con acento (el slug es 'elasticos')", () => {
    expect(isCategorySlug("elásticos")).toBe(false);
    expect(isCategorySlug("elasticos")).toBe(true);
  });
});
