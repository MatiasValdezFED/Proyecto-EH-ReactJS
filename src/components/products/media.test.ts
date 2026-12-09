import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/categories";

// Presupuesto de la media de la home y forma de las ilustraciones (EH-55). jsdom no mide pesos ni
// dibuja SVG: los tests leen los archivos de `public/`.
const publicPath = (...parts: string[]) => join(process.cwd(), "public", ...parts);
const KB = 1024;

describe("peso de la media (EH-55)", () => {
  it("el video del héroe pesa menos de 1,5 MB (antes 6,3 MB)", () => {
    expect(statSync(publicPath("videos", "lanas2.mp4")).size).toBeLessThan(1.5 * 1024 * KB);
  });

  it("la portada del héroe pesa menos de 100 KB", () => {
    expect(statSync(publicPath("images", "hero-poster.jpg")).size).toBeLessThan(100 * KB);
  });
});

describe("ilustraciones por categoría (EH-55)", () => {
  const slugs = [...CATEGORIES.map(({ slug }) => slug), "fallback"];

  it.each(slugs)("%s: SVG 4:3, con nombre accesible y liviano", (slug) => {
    const path = publicPath("images", "products", `${slug}.svg`);
    const svg = readFileSync(path, "utf8");

    // 4:3 como el recuadro de `ProductCard`: `object-fit: cover` no recorta nada.
    expect(svg).toContain('viewBox="0 0 400 300"');
    expect(svg).toMatch(/role="img"\s+aria-label="[^"]+"/);
    expect(statSync(path).size).toBeLessThan(4 * KB);
  });

  it.each(slugs)("%s: no carga nada externo ni ejecuta scripts", (slug) => {
    const svg = readFileSync(publicPath("images", "products", `${slug}.svg`), "utf8");

    expect(svg).not.toMatch(/<script|<image|<foreignObject|href="https?:|url\(["']?https?:/i);
  });

  it.each(slugs)("%s: el fondo es el rosado de la marca, así se funde con la tarjeta", (slug) => {
    const svg = readFileSync(publicPath("images", "products", `${slug}.svg`), "utf8");

    // `--color-surface-tint` (#fbf1f4): la galería usa `object-fit: contain` y no deja franjas.
    expect(svg).toMatch(/<rect width="400" height="300" fill="#fbf1f4"\/>/);
  });
});
