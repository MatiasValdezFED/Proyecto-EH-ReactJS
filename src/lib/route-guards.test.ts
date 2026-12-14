import { describe, expect, it } from "vitest";
import { CATEGORY_SLUGS } from "./categories";
import { isAdminPath, isProtectedAdminPath, shouldReturnNotFound } from "./route-guards";

const params = (query = "") => new URLSearchParams(query);
const ORDER = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

describe("shouldReturnNotFound (EH-23)", () => {
  describe("/category/[category]", () => {
    it.each(CATEGORY_SLUGS)("deja pasar la categoría válida %s", (slug) => {
      expect(shouldReturnNotFound(`/category/${slug}`, params())).toBe(false);
      expect(shouldReturnNotFound(`/category/${slug}/`, params())).toBe(false);
    });

    it.each(["zapatos", "Lanas", "lanas%20", "..", "<script>"])(
      "devuelve 404 para la categoría inválida %j",
      (slug) => {
        expect(shouldReturnNotFound(`/category/${slug}`, params())).toBe(true);
      },
    );

    it("la búsqueda y el orden no cambian el resultado", () => {
      expect(shouldReturnNotFound("/category/lanas", params("q=lana&sort=price-asc"))).toBe(false);
      expect(shouldReturnNotFound("/category/zapatos", params("q=lana"))).toBe(true);
    });
  });

  describe("/checkout/success", () => {
    it("devuelve 404 si el id de la orden no es un UUID", () => {
      expect(shouldReturnNotFound("/checkout/success", params("order=no-es-uuid"))).toBe(true);
      expect(shouldReturnNotFound("/checkout/success", params("order=123"))).toBe(true);
    });

    it("deja pasar un UUID: que exista lo resuelve la página con la base", () => {
      expect(shouldReturnNotFound("/checkout/success", params(`order=${ORDER}`))).toBe(false);
    });

    // La página redirige a `/` cuando no hay un número de orden: eso no es un 404.
    it("sin `order`, vacío o repetido deja pasar, para que la página redirija al catálogo", () => {
      expect(shouldReturnNotFound("/checkout/success", params())).toBe(false);
      expect(shouldReturnNotFound("/checkout/success", params("order="))).toBe(false);
      expect(shouldReturnNotFound("/checkout/success", params(`order=${ORDER}&order=x`))).toBe(
        false,
      );
    });
  });

  it("no toca las demás rutas, incluidos los productos (no tienen un formato de id fijo)", () => {
    expect(shouldReturnNotFound("/", params())).toBe(false);
    expect(shouldReturnNotFound("/item/no-existe", params())).toBe(false);
    expect(shouldReturnNotFound("/cart", params())).toBe(false);
    expect(shouldReturnNotFound("/checkout", params("order=no-es-uuid"))).toBe(false);
  });
});

describe("rutas del panel (EH-67)", () => {
  it.each(["/admin", "/admin/", "/admin/login", "/admin/productos", "/admin/a/b/c"])(
    "%s es del panel",
    (path) => {
      expect(isAdminPath(path)).toBe(true);
    },
  );

  it.each(["/", "/administracion", "/adminx", "/api/admin", "/category/admin", "/Admin"])(
    "%s no es del panel",
    (path) => {
      expect(isAdminPath(path)).toBe(false);
    },
  );

  it.each(["/admin", "/admin/", "/admin/productos", "/admin/login-falso", "/admin/login/otra"])(
    "%s exige sesión",
    (path) => {
      expect(isProtectedAdminPath(path)).toBe(true);
    },
  );

  it.each(["/admin/login", "/admin/login/"])("%s es el login y no exige sesión", (path) => {
    expect(isProtectedAdminPath(path)).toBe(false);
  });

  it("lo que no es del panel nunca exige sesión", () => {
    expect(isProtectedAdminPath("/cart")).toBe(false);
    expect(isProtectedAdminPath("/administracion")).toBe(false);
  });
});
