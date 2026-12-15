import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireAdmin = vi.fn();
const verifyUploadedImage = vi.fn();
const deleteProductImage = vi.fn();
const revalidatePath = vi.fn();
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const onConflictDoNothing = vi.fn();
const values = vi.fn();
const insert = vi.fn();
const limit = vi.fn();

vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/images/storage", () => ({
  verifyUploadedImage: (...args: unknown[]) => verifyUploadedImage(...args),
  deleteProductImage: (...args: unknown[]) => deleteProductImage(...args),
}));
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("@/db", () => ({
  db: {
    insert: (...args: unknown[]) => insert(...args),
    select: () => ({ from: () => ({ where: () => ({ limit: (n: number) => limit(n) }) }) }),
  },
}));

import { createProduct } from "./actions";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const IMAGE = `https://abc.public.blob.vercel-storage.com/products/${ID}.png`;
const valid = {
  id: ID,
  title: "Lana merino",
  category: "lanas",
  description: "",
  price: "1.234,50",
  stock: "12",
  imageUrl: "",
  published: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  verifyUploadedImage.mockResolvedValue(null);
  deleteProductImage.mockResolvedValue(undefined);
  onConflictDoNothing.mockResolvedValue(undefined);
  values.mockReturnValue({ onConflictDoNothing });
  insert.mockReturnValue({ values });
  limit.mockResolvedValue([]);
});

describe("createProduct", () => {
  it("rechaza a un no-admin: no valida, no sube y no escribe nada", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(createProduct(valid)).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(verifyUploadedImage).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rechaza datos inválidos aunque el cliente los haya dejado pasar, y no guarda nada", async () => {
    const result = await createProduct({ ...valid, title: "", price: "gratis", stock: "-3" });
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: {
        title: "Escribí el nombre del producto.",
        price: expect.any(String),
        stock: expect.any(String),
      },
    });
    expect(insert).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("rechaza un cuerpo que ni siquiera es un objeto", async () => {
    for (const input of [null, undefined, "producto", 42, []]) {
      expect((await createProduct(input)).ok).toBe(false);
    }
    expect(insert).not.toHaveBeenCalled();
  });

  it("recalcula el precio en el servidor: guarda centavos enteros", async () => {
    await expect(createProduct(valid)).rejects.toThrow("NEXT_REDIRECT");
    expect(values).toHaveBeenCalledWith({
      id: ID,
      title: "Lana merino",
      description: "",
      priceCents: 123450,
      stock: 12,
      imageUrl: "/images/products/fallback.svg",
      category: "lanas",
      published: true,
    });
  });

  it("guarda con la foto verificada y refresca la tienda y la lista", async () => {
    await expect(createProduct({ ...valid, imageUrl: IMAGE })).rejects.toThrow(
      "NEXT_REDIRECT:/admin/productos?creado=1",
    );
    expect(verifyUploadedImage).toHaveBeenCalledWith(IMAGE);
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: IMAGE }));
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/category/[category]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/productos");
  });

  it("guarda un borrador (no publicado)", async () => {
    await expect(createProduct({ ...valid, published: false })).rejects.toThrow("NEXT_REDIRECT");
    expect(values).toHaveBeenCalledWith(expect.objectContaining({ published: false }));
  });

  it("no guarda si la foto no pasa la verificación", async () => {
    verifyUploadedImage.mockResolvedValue("El archivo no es una imagen válida. Elegí otra foto.");
    const result = await createProduct({ ...valid, imageUrl: IMAGE });
    expect(result).toEqual({
      ok: false,
      message: "El archivo no es una imagen válida. Elegí otra foto.",
      fieldErrors: { imageUrl: "El archivo no es una imagen válida. Elegí otra foto." },
    });
    expect(insert).not.toHaveBeenCalled();
  });

  it("un doble envío con el mismo id no duplica el producto (insert idempotente)", async () => {
    await expect(createProduct(valid)).rejects.toThrow("NEXT_REDIRECT");
    await expect(createProduct(valid)).rejects.toThrow("NEXT_REDIRECT");
    expect(onConflictDoNothing).toHaveBeenCalledTimes(2);
    for (const [options] of onConflictDoNothing.mock.calls) {
      expect(options).toHaveProperty("target");
    }
  });

  it("si falla la base avisa, no redirige y borra la foto sobrante", async () => {
    onConflictDoNothing.mockRejectedValue(new Error("db caída"));
    const result = await createProduct({ ...valid, imageUrl: IMAGE });
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("No pudimos") });
    expect(redirect).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(deleteProductImage).toHaveBeenCalledWith(IMAGE);
  });

  it("no borra una foto que ya usa otro producto", async () => {
    limit.mockResolvedValue([{ id: "otro" }]);
    await createProduct({ ...valid, imageUrl: IMAGE, title: "" });
    expect(deleteProductImage).not.toHaveBeenCalled();
  });
});
