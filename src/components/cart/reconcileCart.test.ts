import { describe, expect, it } from "vitest";
import type { CartAvailability, ProductAvailability } from "@/lib/cart-availability";
import { describeCartChange, reconcileCart } from "./reconcileCart";

const lana = {
  productId: "lana",
  title: "Lana fina",
  priceCents: 120000,
  imageUrl: "/images/products/lana.svg",
  stock: 5,
  quantity: 3,
};
const hilo = { ...lana, productId: "hilo", title: "Hilo", priceCents: 50000, quantity: 1 };

function current(overrides: Partial<typeof lana> = {}): ProductAvailability {
  const { title, priceCents, stock, imageUrl } = { ...lana, ...overrides };
  return { status: "available", title, priceCents, stock, imageUrl };
}
const run = (availability: CartAvailability) => reconcileCart([lana, hilo], availability);

describe("reconcileCart", () => {
  it("no toca un carrito que sigue vigente", () => {
    const items = [lana, hilo];
    const result = reconcileCart(items, { lana: current(), hilo: current(hilo) });

    expect(result.items).toBe(items);
    expect(result.changes).toEqual([]);
  });

  it("quita lo que ya no está disponible y lo que se quedó sin stock", () => {
    const result = run({ lana: { status: "unavailable" }, hilo: current({ ...hilo, stock: 0 }) });

    expect(result.items).toEqual([]);
    expect(result.changes).toEqual([
      { type: "unavailable", productId: "lana", title: "Lana fina" },
      { type: "out-of-stock", productId: "hilo", title: "Hilo" },
    ]);
  });

  it("actualiza el precio y lo avisa; el título y la imagen se actualizan sin aviso", () => {
    const blob = "https://abc.public.blob.vercel-storage.com/products/foto.png";
    const result = run({ lana: current({ priceCents: 150000, title: "Lana", imageUrl: blob }) });

    expect(result.items[0]).toEqual({ ...lana, priceCents: 150000, title: "Lana", imageUrl: blob });
    expect(result.items[1]).toBe(hilo);
    expect(result.changes).toEqual([
      { type: "price", productId: "lana", title: "Lana", priceCents: 150000 },
    ]);
  });

  it("recorta la cantidad al stock nuevo", () => {
    const result = run({ lana: current({ stock: 2 }) });

    expect(result.items[0]).toMatchObject({ stock: 2, quantity: 2 });
    expect(result.changes).toEqual([
      { type: "quantity", productId: "lana", title: "Lana fina", quantity: 2 },
    ]);
  });

  it("si el stock cambia pero alcanza, lo guarda sin avisar", () => {
    const result = run({ lana: current({ stock: 30 }) });

    expect(result.items[0]).toMatchObject({ stock: 30, quantity: 3 });
    expect(result.changes).toEqual([]);
  });

  it("conserva la imagen anterior si la nueva invalidaría el carrito guardado", () => {
    const result = run({ lana: current({ imageUrl: "https://ejemplo.com/foto.png" }) });

    expect(result.items[0].imageUrl).toBe(lana.imageUrl);
  });

  it("los textos usan el singular cuando queda uno", () => {
    const base = { type: "quantity", productId: "lana", title: "Cierre" } as const;

    expect(describeCartChange({ ...base, quantity: 1 })[0]).toBe("Queda solo 1 de ");
    expect(describeCartChange({ ...base, quantity: 2 })[0]).toBe("Quedan solo 2 de ");
  });
});
