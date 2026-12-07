import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// jsdom no aplica hojas de estilo ni media queries: se verifica que el zoom de la imagen exista
// solo dentro de la media query que excluye el movimiento reducido.
const css = readFileSync(path.join(__dirname, "ProductCard.module.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

describe("zoom de la imagen de ProductCard (EH-51)", () => {
  it("el zoom y su transición viven dentro de (hover: hover) y prefers-reduced-motion: no-preference", () => {
    const start = css.indexOf("@media (hover: hover) and (prefers-reduced-motion: no-preference)");
    expect(start).toBeGreaterThan(-1);
    let depth = 0;
    let end = start;
    for (let i = css.indexOf("{", start); i < css.length; i++) {
      if (css[i] === "{") depth++;
      if (css[i] === "}" && --depth === 0) {
        end = i;
        break;
      }
    }
    const guarded = css.slice(start, end + 1);
    expect(guarded).toMatch(/scale\(/);
    expect(guarded).toMatch(/transition:/);
  });

  it("fuera de esa media query no hay ninguna regla con scale()", () => {
    const start = css.indexOf("@media (hover: hover) and (prefers-reduced-motion: no-preference)");
    const outside = css.slice(0, start);
    // `grayscale(` (filtro de "Sin stock") no cuenta: se busca `scale(` suelto.
    expect(outside).not.toMatch(/(^|[^a-z])scale\(/);
  });
});
