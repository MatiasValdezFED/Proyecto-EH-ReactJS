import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { config, proxy } from "./proxy";

const request = (path: string) => new NextRequest(`http://localhost:3000${path}`);
const REWRITE_HEADER = "x-middleware-rewrite";

describe("proxy (EH-23)", () => {
  it("reescribe a la ruta 404 una categoría inexistente", () => {
    const response = proxy(request("/category/zapatos"));

    expect(response.headers.get(REWRITE_HEADER)).toBe("http://localhost:3000/_not-found");
  });

  it("reescribe a la ruta 404 una orden con un id que no es UUID", () => {
    const response = proxy(request("/checkout/success?order=no-es-uuid"));

    expect(response.headers.get(REWRITE_HEADER)).toBe("http://localhost:3000/_not-found");
  });

  it("deja pasar una categoría válida y una orden con formato de UUID", () => {
    expect(proxy(request("/category/lanas")).headers.get(REWRITE_HEADER)).toBeNull();
    expect(
      proxy(request("/checkout/success?order=3f2504e0-4f89-41d3-9a0c-0305e82c3301")).headers.get(
        REWRITE_HEADER,
      ),
    ).toBeNull();
  });

  it("solo corre en las rutas que valida", () => {
    expect(config.matcher).toEqual(["/category/:category", "/checkout/success"]);
  });
});
