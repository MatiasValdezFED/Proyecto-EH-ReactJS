import { afterEach, describe, expect, it, vi } from "vitest";
import { CART_STORAGE_KEY, parseStoredCart, readStoredCart, writeStoredCart } from "./cartStorage";

const lana = {
  productId: "lana",
  title: "Lana fina 2-7",
  priceCents: 120000,
  imageUrl: "/images/products/lanas.svg",
  stock: 5,
  quantity: 2,
};

describe("parseStoredCart", () => {
  it("devuelve los productos de un valor válido", () => {
    expect(parseStoredCart(JSON.stringify({ items: [lana] }))).toEqual([lana]);
  });

  it("sin valor guardado devuelve un carrito vacío", () => {
    expect(parseStoredCart(null)).toEqual([]);
  });

  it("descarta JSON roto sin lanzar", () => {
    expect(parseStoredCart("{esto no es json")).toEqual([]);
  });

  it("descarta un valor que no cumple el esquema", () => {
    expect(parseStoredCart(JSON.stringify({ items: [{ ...lana, quantity: 99 }] }))).toEqual([]);
    expect(parseStoredCart(JSON.stringify([lana]))).toEqual([]);
  });
});

describe("readStoredCart / writeStoredCart", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("guarda con la clave versionada y lo lee de vuelta", () => {
    writeStoredCart([lana]);
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBe(JSON.stringify({ items: [lana] }));
    expect(CART_STORAGE_KEY).toBe("entre-hilos:cart:v1");
    expect(readStoredCart()).toEqual([lana]);
  });

  it("borra la clave cuando el carrito queda vacío", () => {
    writeStoredCart([lana]);
    writeStoredCart([]);
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it("no rompe si localStorage lanza", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("lleno");
    });
    expect(readStoredCart()).toEqual([]);
    expect(() => writeStoredCart([lana])).not.toThrow();
  });
});
