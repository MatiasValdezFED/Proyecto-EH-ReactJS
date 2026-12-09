import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * jsdom no aplica hojas de estilo ni media queries: los tests que vigilan reglas de CSS (movimiento
 * reducido, sticky desde 768 px) leen el archivo. Recibe la ruta desde `src/` y quita los comentarios.
 */
export function readCss(...partsFromSrc: string[]): string {
  return readFileSync(path.join(process.cwd(), "src", ...partsFromSrc), "utf8").replace(
    /\/\*[\s\S]*?\*\//g,
    "",
  );
}

/** Quita del CSS todos los bloques `@media` que empiezan con `header`, con las llaves balanceadas. */
export function withoutMedia(css: string, header: string): string {
  let result = css;
  for (let start = result.indexOf(header); start > -1; start = result.indexOf(header)) {
    let depth = 0;
    let end = result.indexOf("{", start);
    for (; end < result.length; end++) {
      if (result[end] === "{") depth++;
      if (result[end] === "}" && --depth === 0) break;
    }
    result = result.slice(0, start) + result.slice(end + 1);
  }
  return result;
}

/** Declaraciones de animación o transición (no sus `@keyframes`, que solo describen un movimiento). */
export const MOTION_DECLARATION = /\b(animation|transition)(-[a-z]+)?\s*:/;

export const NO_PREFERENCE = "@media (prefers-reduced-motion: no-preference)";
