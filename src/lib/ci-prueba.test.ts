import { describe, expect, it } from "vitest";

describe("prueba descartable de la CI", () => {
  it("falla a propósito", () => {
    expect(1 + 1).toBe(3);
  });
});
