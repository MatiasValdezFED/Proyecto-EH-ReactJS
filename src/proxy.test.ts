import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { config, NOT_FOUND_PATH, proxy } from "./proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest(`http://localhost:3000${path}`, cookie ? { headers: { cookie } } : undefined);
const REWRITE_HEADER = "x-middleware-rewrite";

describe("proxy (EH-23)", () => {
  it("reescribe a la ruta 404 una categoría inexistente", () => {
    const response = proxy(request("/category/zapatos"));

    expect(response.headers.get(REWRITE_HEADER)).toBe("http://localhost:3000/_ruta-inexistente");
  });

  it("reescribe a la ruta 404 una orden con un id que no es UUID", () => {
    const response = proxy(request("/checkout/success?order=no-es-uuid"));

    expect(response.headers.get(REWRITE_HEADER)).toBe("http://localhost:3000/_ruta-inexistente");
  });

  // Regresión (EH-59): reescribir a `/_not-found` respondía 404 en local pero 200 en Vercel.
  it("reescribe a una ruta que ninguna página sirve y no a `/_not-found`", () => {
    const segment = NOT_FOUND_PATH.split("/")[1];

    expect(NOT_FOUND_PATH).not.toBe("/_not-found");
    expect(existsSync(join(__dirname, "app", segment))).toBe(false);
    expect(existsSync(join(__dirname, "app", `${segment}.tsx`))).toBe(false);
  });

  it("deja pasar una categoría válida y una orden con formato de UUID", () => {
    expect(proxy(request("/category/lanas")).headers.get(REWRITE_HEADER)).toBeNull();
    expect(
      proxy(request("/checkout/success?order=3f2504e0-4f89-41d3-9a0c-0305e82c3301")).headers.get(
        REWRITE_HEADER,
      ),
    ).toBeNull();
  });

  it("solo corre en las rutas que valida y en el panel", () => {
    expect(config.matcher).toEqual(["/category/:category", "/checkout/success", "/admin/:path*"]);
  });
});

describe("proxy: protección de /admin (EH-67)", () => {
  const SESSION = "better-auth.session_token=abc.def";
  const SECURE_SESSION = "__Secure-better-auth.session_token=abc.def";

  it.each(["/admin", "/admin/productos", "/admin/productos/nuevo", "/admin/"])(
    "un anónimo en %s va a /admin/login",
    (path) => {
      const response = proxy(request(path));

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toBe("http://localhost:3000/admin/login");
    },
  );

  it("una cookie ajena no cuenta como sesión", () => {
    const response = proxy(request("/admin/productos", "otra=1; theme=dark"));

    expect(response.headers.get("location")).toBe("http://localhost:3000/admin/login");
  });

  it.each([SESSION, SECURE_SESSION])("con la cookie de sesión (%s) deja pasar", (cookie) => {
    const response = proxy(request("/admin/productos", cookie));

    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("deja pasar /admin/login sin sesión (si no, redirigiría a sí mismo)", () => {
    for (const path of ["/admin/login", "/admin/login/"]) {
      const response = proxy(request(path));
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("no confunde /admin/login-falso ni /admin/login/otra con el login", () => {
    for (const path of ["/admin/login-falso", "/admin/login/otra", "/admin/loginx"]) {
      expect(proxy(request(path)).headers.get("location")).toBe(
        "http://localhost:3000/admin/login",
      );
    }
  });

  it("las respuestas del panel (redirección y paso) llevan Cache-Control: no-store", () => {
    expect(proxy(request("/admin/productos")).headers.get("cache-control")).toBe("no-store");
    expect(proxy(request("/admin/productos", SESSION)).headers.get("cache-control")).toBe(
      "no-store",
    );
    expect(proxy(request("/admin/login")).headers.get("cache-control")).toBe("no-store");
  });

  it("no toca el resto del sitio: ni redirige ni agrega no-store", () => {
    for (const path of ["/", "/cart", "/administracion", "/category/lanas"]) {
      const response = proxy(request(path));
      expect(response.headers.get("location")).toBeNull();
      expect(response.headers.get("cache-control")).toBeNull();
    }
  });

  // Regresión: sumar el panel no debe romper los 404 de EH-59.
  it("sigue reescribiendo a 404 las categorías y órdenes inválidas", () => {
    expect(proxy(request("/category/zapatos")).headers.get(REWRITE_HEADER)).toBe(
      "http://localhost:3000/_ruta-inexistente",
    );
    expect(proxy(request("/checkout/success?order=x")).headers.get(REWRITE_HEADER)).toBe(
      "http://localhost:3000/_ruta-inexistente",
    );
  });
});
