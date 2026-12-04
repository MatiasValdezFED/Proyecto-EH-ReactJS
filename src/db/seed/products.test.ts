import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORY_SLUGS } from "@/lib/categories";

type SeedProduct = { id: string; imageUrl: string; category: string };

const products: SeedProduct[] = JSON.parse(
  readFileSync(path.join(__dirname, "products.json"), "utf8"),
);

describe("products.json (seed)", () => {
  it("ninguna imageUrl apunta a Firebase Storage", () => {
    for (const product of products) {
      expect(product.imageUrl).not.toContain("firebasestorage.googleapis.com");
    }
  });

  it("cada imageUrl es un archivo existente en public/", () => {
    for (const product of products) {
      expect(product.imageUrl).toMatch(/^\/images\/products\/[a-z-]+\.svg$/);
      expect(existsSync(path.join(process.cwd(), "public", product.imageUrl))).toBe(true);
    }
  });

  it("hay una imagen por cada categoría y una de respaldo", () => {
    for (const slug of [...CATEGORY_SLUGS, "fallback"]) {
      expect(
        existsSync(path.join(process.cwd(), "public", "images", "products", `${slug}.svg`)),
      ).toBe(true);
    }
  });
});
