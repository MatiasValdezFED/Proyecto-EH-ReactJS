import { describe, expect, it } from "vitest";
import { storedCartSchema } from "./cart";

const item = {
  productId: "lana",
  title: "Lana fina 2-7",
  priceCents: 120000,
  imageUrl: "/images/products/lanas.svg",
  stock: 5,
  quantity: 2,
};

describe("storedCartSchema", () => {
  it("acepta un carrito válido y uno vacío", () => {
    expect(storedCartSchema.safeParse({ items: [item] }).success).toBe(true);
    expect(storedCartSchema.safeParse({ items: [] }).success).toBe(true);
  });

  it.each([
    ["no es un objeto", "hola"],
    ["no tiene items", {}],
    ["items no es una lista", { items: "x" }],
    ["precio negativo", { items: [{ ...item, priceCents: -1 }] }],
    ["precio decimal", { items: [{ ...item, priceCents: 10.5 }] }],
    ["cantidad cero", { items: [{ ...item, quantity: 0 }] }],
    ["cantidad mayor al stock", { items: [{ ...item, quantity: 6 }] }],
    ["falta el título", { items: [{ ...item, title: undefined }] }],
    ["productos repetidos", { items: [item, item] }],
  ])("rechaza si %s", (_caso, value) => {
    expect(storedCartSchema.safeParse(value).success).toBe(false);
  });

  it("solo admite imágenes locales", () => {
    for (const imageUrl of ["https://malo.example/x.png", "//malo.example/x.png", "javascript:1"]) {
      expect(storedCartSchema.safeParse({ items: [{ ...item, imageUrl }] }).success).toBe(false);
    }
  });
});
