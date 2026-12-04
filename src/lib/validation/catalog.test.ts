import { describe, expect, it } from "vitest";
import { parseCatalogSearchParams } from "./catalog";

describe("parseCatalogSearchParams", () => {
  it("sin parámetros usa los defaults", () => {
    expect(parseCatalogSearchParams({})).toEqual({ query: undefined, sort: "name" });
  });

  it("acepta una búsqueda y un orden válidos", () => {
    expect(parseCatalogSearchParams({ q: "hilo", sort: "price-desc" })).toEqual({
      query: "hilo",
      sort: "price-desc",
    });
  });

  it("un orden inválido se ignora y usa el default, sin error", () => {
    expect(parseCatalogSearchParams({ sort: "invalido" }).sort).toBe("name");
    expect(parseCatalogSearchParams({ sort: "" }).sort).toBe("name");
  });

  it("un parámetro repetido (array) se ignora", () => {
    expect(parseCatalogSearchParams({ q: ["a", "b"], sort: ["price-asc", "name"] })).toEqual({
      query: undefined,
      sort: "name",
    });
  });

  it("recorta espacios y trata una búsqueda vacía como ausente", () => {
    expect(parseCatalogSearchParams({ q: "  lana  " }).query).toBe("lana");
    expect(parseCatalogSearchParams({ q: "   " }).query).toBeUndefined();
  });

  it("recorta la búsqueda a 100 caracteres", () => {
    expect(parseCatalogSearchParams({ q: "x".repeat(500) }).query).toHaveLength(100);
  });

  it("deja pasar % y _ tal cual: el escape se hace al consultar", () => {
    expect(parseCatalogSearchParams({ q: "50%_" }).query).toBe("50%_");
  });

  it("ignora parámetros desconocidos", () => {
    expect(parseCatalogSearchParams({ otro: "x" })).toEqual({ query: undefined, sort: "name" });
  });
});
