import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// jsdom no aplica hojas de estilo: se verifica que la regla que oculta la tienda bajo /admin exista,
// y que el layout raíz marque lo que hay que ocultar.
const css = readFileSync(path.join(__dirname, "globals.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);
const layout = readFileSync(path.join(__dirname, "layout.tsx"), "utf8");

describe("la tienda cede el lugar al panel (EH-68)", () => {
  it("oculta el chrome de la tienda solo cuando hay una pantalla del panel", () => {
    expect(css).toMatch(
      /body:has\(\[data-admin-screen\]\)\s+\[data-store-chrome\]\s*\{\s*display:\s*none/,
    );
  });

  it("sin pantalla del panel (una 404, por ejemplo) el chrome no se oculta ni altera el diseño", () => {
    expect(css).toMatch(/\[data-store-chrome\]\s*\{\s*display:\s*contents/);
  });

  it("el layout raíz marca el encabezado, el carrito, el footer y el botón de WhatsApp", () => {
    expect(layout.match(/data-store-chrome/g)?.length).toBeGreaterThanOrEqual(4);
    for (const component of ["NavBar", "CartDrawer", "Footer", "WhatsAppButton"]) {
      expect(layout).toMatch(
        new RegExp(`<div data-store-chrome>[\\s\\S]*?<${component} />[\\s\\S]*?</div>`),
      );
    }
  });
});
