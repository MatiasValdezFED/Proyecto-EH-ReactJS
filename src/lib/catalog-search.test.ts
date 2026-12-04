import { describe, expect, it } from "vitest";
import {
  buildCatalogHref,
  escapeLike,
  MAX_QUERY_LENGTH,
  normalizeQuery,
  toContainsPattern,
} from "./catalog-search";

describe("escapeLike", () => {
  it("escapa % y _ para que se busquen literales", () => {
    expect(escapeLike("100%")).toBe("100\\%");
    expect(escapeLike("lana_fina")).toBe("lana\\_fina");
    expect(escapeLike("%_%")).toBe("\\%\\_\\%");
  });

  it("escapa la barra invertida, que es el escape de LIKE", () => {
    expect(escapeLike("a\\b")).toBe("a\\\\b");
    expect(escapeLike("\\%")).toBe("\\\\\\%");
  });

  it("deja igual el texto sin comodines", () => {
    expect(escapeLike("Hilo rojo 40")).toBe("Hilo rojo 40");
  });
});

describe("normalizeQuery", () => {
  it("recorta espacios y devuelve undefined si queda vacío", () => {
    expect(normalizeQuery("  lana  ")).toBe("lana");
    expect(normalizeQuery("   ")).toBeUndefined();
    expect(normalizeQuery("")).toBeUndefined();
  });

  it("recorta a 100 caracteres", () => {
    expect(normalizeQuery("a".repeat(250))).toBe("a".repeat(MAX_QUERY_LENGTH));
  });

  it("no parte un carácter fuera del plano básico al recortar", () => {
    const result = normalizeQuery("🧶".repeat(150));
    expect(result).toBe("🧶".repeat(MAX_QUERY_LENGTH));
  });
});

describe("toContainsPattern", () => {
  it("arma el patrón con el término escapado entre %", () => {
    expect(toContainsPattern("lana")).toBe("%lana%");
    expect(toContainsPattern("50%_off")).toBe("%50\\%\\_off%");
  });

  it("un término solo de comodines se busca literal, no coincide con todo", () => {
    expect(toContainsPattern("%")).toBe("%\\%%");
  });

  it("no hay patrón si no queda nada que buscar", () => {
    expect(toContainsPattern("   ")).toBeUndefined();
  });
});

describe("buildCatalogHref", () => {
  it("omite los valores por defecto", () => {
    expect(buildCatalogHref("/", {})).toBe("/");
    expect(buildCatalogHref("/", { sort: "name" })).toBe("/");
  });

  it("incluye q y sort y codifica el texto", () => {
    expect(buildCatalogHref("/category/hilos", { query: "rojo & azul", sort: "price-asc" })).toBe(
      "/category/hilos?q=rojo+%26+azul&sort=price-asc",
    );
  });
});
