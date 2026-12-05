import { describe, expect, it } from "vitest";
import { buildOpenGraph, ogImageFor, truncateDescription } from "./seo";

describe("truncateDescription", () => {
  it("deja igual un texto de hasta 160 caracteres", () => {
    const text = "a".repeat(160);
    expect(truncateDescription(text)).toBe(text);
  });

  it("recorta a 160 caracteres como máximo, en una palabra entera y con puntos suspensivos", () => {
    const text = "lana ".repeat(60);
    const result = truncateDescription(text);

    expect(result.length).toBeLessThanOrEqual(160);
    expect(result.endsWith("lana…")).toBe(true);
  });

  it("corta en seco si no hay espacios, sin pasarse del máximo", () => {
    const result = truncateDescription("x".repeat(300));
    expect(result).toHaveLength(160);
    expect(result.endsWith("…")).toBe(true);
  });

  it("normaliza espacios y saltos de línea", () => {
    expect(truncateDescription("  Lana   fina\n\n2-7  ")).toBe("Lana fina 2-7");
  });
});

describe("buildOpenGraph", () => {
  it("incluye idioma, tipo y nombre del sitio además de los datos de la página", () => {
    expect(buildOpenGraph({ title: "Lanas", description: "d", images: ["/a.png"] })).toEqual({
      type: "website",
      locale: "es_AR",
      siteName: "Entre Hilos",
      title: "Lanas",
      description: "d",
      images: ["/a.png"],
    });
  });

  it("sin imágenes propias usa la imagen de marca, para que todas las páginas tengan vista previa", () => {
    expect(buildOpenGraph({ title: "Lanas" }).images).toEqual(["/opengraph-image.png"]);
  });
});

describe("ogImageFor", () => {
  it("usa la imagen del producto si es raster", () => {
    expect(ogImageFor("/images/products/lana.jpg")).toBe("/images/products/lana.jpg");
    expect(ogImageFor("https://cdn.example.com/lana.PNG?v=2")).toBe(
      "https://cdn.example.com/lana.PNG?v=2",
    );
  });

  it("con un SVG cae a la imagen de marca, porque las redes no lo muestran", () => {
    expect(ogImageFor("/images/products/lanas.svg")).toBe("/opengraph-image.png");
  });
});
