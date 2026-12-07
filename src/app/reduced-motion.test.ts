import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// jsdom no aplica hojas de estilo ni media queries: se verifica que la regla global exista y
// que cubra todo lo que se anima (animaciones, transiciones y View Transitions).
const css = readFileSync(path.join(__dirname, "globals.css"), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

function reducedMotionBlock(): string {
  const start = css.indexOf("@media (prefers-reduced-motion: reduce)");
  expect(start).toBeGreaterThan(-1);
  // Toma el bloque completo balanceando llaves.
  let depth = 0;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(start, i + 1);
  }
  throw new Error("Bloque sin cerrar");
}

describe("regla global de movimiento reducido", () => {
  const block = reducedMotionBlock();

  it("anula animaciones y transiciones de todos los elementos", () => {
    expect(block).toMatch(/\*,\s*\*::before,\s*\*::after/);
    expect(block).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    expect(block).toMatch(/animation-iteration-count:\s*1\s*!important/);
    expect(block).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
    expect(block).toMatch(/transition-delay:\s*0s\s*!important/);
    expect(block).toMatch(/scroll-behavior:\s*auto\s*!important/);
  });

  it("anula también las View Transitions", () => {
    expect(block).toMatch(/::view-transition-old\(\*\)/);
    expect(block).toMatch(/::view-transition-new\(\*\)/);
    expect(block).toMatch(/::view-transition-group\(\*\)/);
  });
});
