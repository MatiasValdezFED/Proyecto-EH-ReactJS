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

describe("parseStoredCart: formato (antes validado con Zod, EH-56)", () => {
  const parse = (value: unknown) => parseStoredCart(JSON.stringify(value));

  it("acepta un carrito vacío", () => {
    expect(parse({ items: [] })).toEqual([]);
  });

  it("descarta los campos que no conoce", () => {
    expect(parse({ items: [{ ...lana, extra: "x" }] })).toEqual([lana]);
  });

  it.each([
    ["no es un objeto", "hola"],
    ["es null", null],
    ["no tiene items", {}],
    ["items no es una lista", { items: "x" }],
    ["precio negativo", { items: [{ ...lana, priceCents: -1 }] }],
    ["precio decimal", { items: [{ ...lana, priceCents: 10.5 }] }],
    ["precio como texto", { items: [{ ...lana, priceCents: "100" }] }],
    ["cantidad cero", { items: [{ ...lana, quantity: 0 }] }],
    ["cantidad mayor al stock", { items: [{ ...lana, quantity: 6 }] }],
    ["stock cero", { items: [{ ...lana, stock: 0, quantity: 1 }] }],
    ["falta el título", { items: [{ ...lana, title: undefined }] }],
    ["título vacío", { items: [{ ...lana, title: "" }] }],
    ["título de más de 200 caracteres", { items: [{ ...lana, title: "x".repeat(201) }] }],
    ["productId vacío", { items: [{ ...lana, productId: "" }] }],
    ["un producto es null", { items: [lana, null] }],
    [
      "un producto es inválido entre otros válidos",
      { items: [lana, { ...lana, productId: "b", quantity: 0 }] },
    ],
    ["productos repetidos", { items: [lana, lana] }],
    [
      "más de 200 productos",
      { items: Array.from({ length: 201 }, (_, i) => ({ ...lana, productId: String(i) })) },
    ],
  ])("devuelve un carrito vacío si %s", (_caso, value) => {
    expect(parse(value)).toEqual([]);
  });

  it("solo admite imágenes locales", () => {
    for (const imageUrl of ["https://malo.example/x.png", "//malo.example/x.png", "javascript:1"]) {
      expect(parse({ items: [{ ...lana, imageUrl }] })).toEqual([]);
    }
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

// Regresión (EH-79): las fotos subidas desde el panel viven en Vercel Blob y el carrito solo
// aceptaba rutas locales, así que al recargar se descartaba entero.
describe("parseStoredCart con imágenes subidas desde el panel", () => {
  const item = { productId: "p", title: "Lana", priceCents: 1, stock: 1, quantity: 1 };
  const parse = (imageUrl: string) =>
    parseStoredCart(JSON.stringify({ items: [{ ...item, imageUrl }] }));

  it("acepta una foto de Vercel Blob", () => {
    expect(parse("https://abc123.public.blob.vercel-storage.com/products/foto.png")).toHaveLength(
      1,
    );
  });

  it.each([
    "https://ejemplo.com/products/foto.png",
    "https://public.blob.vercel-storage.com.ejemplo.com/products/foto.png",
    "http://abc123.public.blob.vercel-storage.com/products/foto.png",
    "//abc123.public.blob.vercel-storage.com/products/foto.png",
  ])("rechaza %s", (imageUrl) => {
    expect(parse(imageUrl)).toEqual([]);
  });
});
