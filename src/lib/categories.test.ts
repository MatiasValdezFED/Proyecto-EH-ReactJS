import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CATEGORY_SLUGS, isCategorySlug } from "./categories";

describe("isCategorySlug", () => {
  it("acepta todos los slugs válidos", () => {
    for (const slug of CATEGORY_SLUGS) {
      assert.equal(isCategorySlug(slug), true);
    }
  });

  it("rechaza valores inválidos", () => {
    for (const value of ["", "botones", "Hilos", "HILOS", " hilos", "constructor"]) {
      assert.equal(isCategorySlug(value), false);
    }
  });

  it("rechaza la versión con acento (el slug es 'elasticos')", () => {
    assert.equal(isCategorySlug("elásticos"), false);
    assert.equal(isCategorySlug("elasticos"), true);
  });
});
