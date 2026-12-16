import { describe, expect, it } from "vitest";
import { loginHref, safeReturnPath } from "./safe-redirect";

describe("safeReturnPath (EH-66)", () => {
  it.each([
    ["/", "/"],
    ["/category/lanas", "/category/lanas"],
    ["/item/abc123", "/item/abc123"],
    ["/cart", "/cart"],
    ["/category/lanas?orden=precio", "/category/lanas?orden=precio"],
    ["/nosotros#horarios", "/nosotros"],
  ])("acepta la ruta propia %s", (input, expected) => {
    expect(safeReturnPath(input)).toBe(expected);
  });

  it.each([
    "https://evil.example/robo",
    "http://evil.example",
    "//evil.example",
    "//evil.example/ruta",
    "/\\evil.example",
    "\\\\evil.example",
    "/\\/evil.example",
    "javascript:alert(1)",
    "data:text/html,<script>1</script>",
    "evil.example",
    "category/lanas",
    "",
    "   ",
    "/ruta\nSet-Cookie: x=1",
    "/ruta\twith-tab",
    "/ruta\\con-barra-invertida",
    "/%0d%0a/evil",
  ])("rechaza el destino externo o malformado %j y cae a la home", (input) => {
    const result = safeReturnPath(input);
    // Lo único aceptable es la home o una ruta propia sin host: nunca algo que cambie de origen.
    expect(result.startsWith("/") && !result.startsWith("//")).toBe(true);
    expect(() => new URL(result, "https://tienda.example")).not.toThrow();
    expect(new URL(result, "https://tienda.example").origin).toBe("https://tienda.example");
    if (input !== "/%0d%0a/evil") expect(result).toBe("/");
  });

  it("rechaza lo que no es texto", () => {
    for (const input of [undefined, null, 42, {}, true]) expect(safeReturnPath(input)).toBe("/");
  });

  it("toma el primer valor si el parámetro viene repetido", () => {
    expect(safeReturnPath(["/cart", "https://evil.example"])).toBe("/cart");
    expect(safeReturnPath(["https://evil.example", "/cart"])).toBe("/");
  });

  it("no vuelve a la pantalla de ingreso ni a la API (evita bucles)", () => {
    expect(safeReturnPath("/ingresar")).toBe("/");
    expect(safeReturnPath("/ingresar?volver=/cart")).toBe("/");
    expect(safeReturnPath("/api/auth/sign-out")).toBe("/");
  });

  it("rechaza rutas absurdamente largas", () => {
    expect(safeReturnPath(`/${"a".repeat(600)}`)).toBe("/");
  });

  it("usa el valor por defecto que se le pase", () => {
    expect(safeReturnPath("//evil.example", "/cart")).toBe("/cart");
  });
});

describe("loginHref (EH-66)", () => {
  it("lleva la ruta actual en el parámetro `volver`, codificada", () => {
    expect(loginHref("/category/lanas")).toBe("/ingresar?volver=%2Fcategory%2Flanas");
  });

  it("desde la home o con una ruta no válida no agrega parámetro", () => {
    expect(loginHref("/")).toBe("/ingresar");
    expect(loginHref(null)).toBe("/ingresar");
    expect(loginHref(undefined)).toBe("/ingresar");
    expect(loginHref("//evil.example")).toBe("/ingresar");
    expect(loginHref("/ingresar")).toBe("/ingresar");
  });
});
