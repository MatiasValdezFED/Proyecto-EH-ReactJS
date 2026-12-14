import { describe, expect, it } from "vitest";
import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  buildAdminProductsHref,
  hasActiveFilters,
  parseAdminProductFilters,
} from "./admin-product-filters";

const DEFAULTS = {
  query: undefined,
  category: undefined,
  status: undefined,
  sort: "recent",
  page: 1,
};

describe("parseAdminProductFilters (EH-71)", () => {
  it("sin parámetros usa los valores por defecto", () => {
    expect(parseAdminProductFilters({})).toEqual(DEFAULTS);
  });

  it("lee búsqueda, categoría, estado, orden y página", () => {
    expect(
      parseAdminProductFilters({
        q: "  lana merino ",
        category: "lanas",
        status: "hidden",
        sort: "stock-asc",
        page: "3",
      }),
    ).toEqual({
      query: "lana merino",
      category: "lanas",
      status: "hidden",
      sort: "stock-asc",
      page: 3,
    });
  });

  it.each([
    ["una categoría que no existe", { category: "ropa" }],
    ["un estado desconocido", { status: "borrado" }],
    ["un orden desconocido", { sort: "precio" }],
    ["una búsqueda vacía", { q: "   " }],
    [
      "parámetros repetidos",
      { q: ["a", "b"], category: ["hilos", "lanas"], sort: ["name", "name"] },
    ],
  ])("ignora %s y no falla", (_name, raw) => {
    expect(parseAdminProductFilters(raw)).toEqual(DEFAULTS);
  });

  it.each(["0", "-1", "1.5", "abc", "", "1e3", " 2", "99999999"])(
    "la página %j inválida vuelve a la 1",
    (page) => {
      expect(parseAdminProductFilters({ page }).page).toBe(1);
    },
  );

  it("una página repetida (?page=2&page=3) no se cuela", () => {
    expect(parseAdminProductFilters({ page: ["2", "3"] }).page).toBe(1);
  });

  it("recorta la búsqueda a 100 caracteres", () => {
    expect(parseAdminProductFilters({ q: "a".repeat(300) }).query).toHaveLength(100);
  });
});

describe("buildAdminProductsHref (EH-71)", () => {
  it("sin filtros es la ruta sola", () => {
    expect(buildAdminProductsHref()).toBe("/admin/productos");
    expect(buildAdminProductsHref(DEFAULTS as never)).toBe("/admin/productos");
  });

  it("omite el orden por defecto y la página 1", () => {
    expect(buildAdminProductsHref({ sort: "recent", page: 1 })).toBe("/admin/productos");
  });

  it("incluye solo lo que no es por defecto, con el texto codificado", () => {
    expect(
      buildAdminProductsHref({
        query: "hilo & aguja",
        category: "hilos",
        status: "published",
        sort: "name",
        page: 2,
      }),
    ).toBe("/admin/productos?q=hilo+%26+aguja&category=hilos&status=published&sort=name&page=2");
  });

  it("lo que arma se vuelve a leer igual (ida y vuelta)", () => {
    const filters = {
      query: "lana",
      category: "lanas" as const,
      status: "hidden" as const,
      sort: "stock-asc" as const,
      page: 4,
    };
    const params = Object.fromEntries(
      new URL(buildAdminProductsHref(filters), "http://x").searchParams,
    );
    expect(parseAdminProductFilters(params)).toEqual(filters);
  });
});

describe("hasActiveFilters (EH-71)", () => {
  it("el orden no cuenta como filtro", () => {
    expect(hasActiveFilters({ query: undefined, category: undefined, status: undefined })).toBe(
      false,
    );
  });

  it.each([{ query: "x" }, { category: "hilos" as const }, { status: "hidden" as const }])(
    "%j es un filtro activo",
    (active) => {
      expect(
        hasActiveFilters({ query: undefined, category: undefined, status: undefined, ...active }),
      ).toBe(true);
    },
  );
});

it("pagina de a 20 productos", () => {
  expect(ADMIN_PRODUCTS_PAGE_SIZE).toBe(20);
});
