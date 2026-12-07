import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// jsdom no aplica hojas de estilo ni media queries: se leen los CSS para vigilar las reglas que
// piden los criterios de EH-52.
const read = (...parts: string[]) =>
  readFileSync(path.join(__dirname, ...parts), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** Texto del primer bloque `@media` que empieza con `header`, con las llaves balanceadas. */
function mediaBlock(css: string, header: string): string {
  const start = css.indexOf(header);
  expect(start, `no se encontró ${header}`).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(start, i + 1);
  }
  throw new Error("Bloque sin cerrar");
}

describe("zoom de la imagen del detalle", () => {
  const css = read("ProductGallery.module.css");

  it("todo scale() vive dentro de una media query sin movimiento reducido", () => {
    const outside = css
      .replace(mediaBlock(css, "@media (prefers-reduced-motion: no-preference)"), "")
      .replace(
        mediaBlock(
          css,
          "@media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        ),
        "",
      );
    expect(outside).not.toMatch(/scale\(/);
  });
});

describe("animación de confirmación al agregar", () => {
  it.each(["ItemCount.module.css", "AddToCart.module.css"])(
    "%s anima solo sin movimiento reducido",
    (file) => {
      const css = read(file);
      const guarded = mediaBlock(css, "@media (prefers-reduced-motion: no-preference)");
      expect(guarded).toMatch(/animation:/);
      expect(css.replace(guarded, "")).not.toMatch(/animation:/);
    },
  );
});

describe("barra fija de compra en mobile", () => {
  it("se oculta desde 768 px", () => {
    const css = read("AddToCart.module.css");
    expect(mediaBlock(css, "@media (min-width: 768px)")).toMatch(/display:\s*none/);
  });

  it("globals.css sube el botón de WhatsApp y deja espacio bajo el footer con la altura de la barra", () => {
    const css = readFileSync(path.join(__dirname, "../../app/globals.css"), "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    const block = mediaBlock(css, "@media (max-width: 767.98px)");
    expect(block).toMatch(
      /body:has\(\[data-purchase-bar\]\)\s*\{[^}]*padding-bottom:\s*var\(--purchase-bar-height\)/,
    );
    expect(block).toMatch(
      /body:has\(\[data-purchase-bar\]\)\s*\.whatsappButton\s*\{[^}]*bottom:\s*calc\(var\(--purchase-bar-height\)/,
    );
  });
});

describe("sticky del bloque de compra", () => {
  it("el bloque de compra es sticky solo desde 768 px", () => {
    const css = read("ProductDetail.module.css");
    expect(mediaBlock(css, "@media (min-width: 768px)")).toMatch(/position:\s*sticky/);
    expect(css.replace(mediaBlock(css, "@media (min-width: 768px)"), "")).not.toMatch(/sticky/);
  });
});
