import { describe, expect, it } from "vitest";
import { readCss as read, withoutMedia } from "@/test/css";

// jsdom no aplica hojas de estilo ni media queries: se leen los CSS para vigilar los criterios de
// EH-53 que no se ven en los tests de componentes.

const FILES = {
  "el carrito": ["components", "cart", "CartView.module.css"],
  "el resumen del checkout": ["components", "checkout", "CheckoutSummary.module.css"],
  "los campos del checkout": ["components", "checkout", "CheckoutField.module.css"],
  "la página de éxito": ["app", "checkout", "success", "page.module.css"],
} as const;

describe("movimiento reducido en carrito, checkout y éxito (EH-53)", () => {
  it.each(Object.entries(FILES))(
    "%s: toda animación y transición vive en `prefers-reduced-motion: no-preference`",
    (_name, parts) => {
      const css = withoutMedia(read(...parts), "@media (prefers-reduced-motion: no-preference)");
      expect(css).not.toMatch(/\banimation(-[a-z]+)?\s*:/);
      expect(css).not.toMatch(/\btransition(-[a-z]+)?\s*:/);
    },
  );

  it("el carrito anima la entrada y la salida de las filas", () => {
    const css = read(...FILES["el carrito"]);
    expect(css).toMatch(/\.row\s*\{[^}]*animation:\s*row-enter/);
    expect(css).toMatch(/\.row\[data-leaving="true"\][^{]*\{[^}]*animation:\s*row-exit/);
  });
});

describe("el footer no salta al leer el carrito guardado (EH-56)", () => {
  it.each([
    ["el carrito", FILES["el carrito"]],
    ["el checkout", ["components", "checkout", "CheckoutForm.module.css"]],
  ] as const)(
    "%s: el main ocupa al menos una pantalla menos el header (el footer empieza fuera de la vista)",
    (_name, parts) => {
      const page = read(...parts).match(/\.page\s*\{([^}]*)\}/)?.[1] ?? "";
      expect(page).toMatch(/min-height:\s*calc\(100svh - var\(--header-height\)\)/);
    },
  );
});

describe("resumen fijo en escritorio (EH-53)", () => {
  it.each([
    ["el carrito", FILES["el carrito"]],
    ["el checkout", FILES["el resumen del checkout"]],
  ] as const)("%s: el resumen es sticky solo desde 768 px", (_name, parts) => {
    const css = read(...parts);
    expect(css.match(/position:\s*sticky/g)).toHaveLength(1);
    const outside = withoutMedia(css, "@media (min-width: 768px)");
    expect(outside).not.toMatch(/position:\s*sticky/);
  });

  it("en mobile el detalle del resumen del checkout empieza plegado y desde 768 px queda abierto", () => {
    const css = read(...FILES["el resumen del checkout"]);
    expect(withoutMedia(css, "@media (min-width: 768px)")).toMatch(
      /\.body\s*\{[^}]*grid-template-rows:\s*0fr/,
    );
    expect(css).toMatch(/@media \(min-width: 768px\)[\s\S]*\.toggle\s*\{\s*display:\s*none/);
  });
});
