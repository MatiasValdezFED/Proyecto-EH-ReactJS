import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireAdmin = vi.fn();
const getAdminProductById = vi.fn();
const verifyUploadedImage = vi.fn();
const deleteProductImage = vi.fn();
const revalidatePath = vi.fn();
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const update = vi.fn();
const set = vi.fn();
const where = vi.fn();
const limit = vi.fn();

vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/admin-products", () => ({
  getAdminProductById: (...args: unknown[]) => getAdminProductById(...args),
}));
vi.mock("@/lib/images/storage", () => ({
  verifyUploadedImage: (...args: unknown[]) => verifyUploadedImage(...args),
  deleteProductImage: (...args: unknown[]) => deleteProductImage(...args),
}));
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => redirect(url) }));
vi.mock("@/db", () => ({
  db: {
    update: (...args: unknown[]) => update(...args),
    select: () => ({ from: () => ({ where: () => ({ limit: (n: number) => limit(n) }) }) }),
  },
}));

import { updateProduct } from "./actions";

const OLD_PHOTO = "https://abc.public.blob.vercel-storage.com/products/old.png";
const NEW_PHOTO = "https://abc.public.blob.vercel-storage.com/products/new.png";
const FALLBACK = "/images/products/fallback.svg";

const current = {
  id: "firestore-1",
  title: "Lana",
  description: "",
  priceCents: 150000,
  stock: 20,
  imageUrl: "/images/products/lanas.svg",
  category: "lanas",
  published: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const valid = {
  id: "firestore-1",
  title: "Lana merino",
  category: "lanas",
  description: "Suave",
  price: "1.600,50",
  stock: "20",
  originalStock: "20",
  imageUrl: "/images/products/lanas.svg",
  published: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  getAdminProductById.mockResolvedValue(current);
  verifyUploadedImage.mockResolvedValue(null);
  deleteProductImage.mockResolvedValue(undefined);
  limit.mockResolvedValue([]);
  where.mockResolvedValue(undefined);
  set.mockReturnValue({ where });
  update.mockReturnValue({ set });
});

describe("updateProduct (EH-73)", () => {
  it("rechaza a un no-admin: no valida, no lee y no escribe", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(updateProduct(valid)).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(getAdminProductById).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(deleteProductImage).not.toHaveBeenCalled();
  });

  it("rechaza datos inválidos aunque el cliente los haya dejado pasar", async () => {
    const result = await updateProduct({ ...valid, title: "", price: "gratis", stock: "-3" });
    expect(result).toMatchObject({
      ok: false,
      fieldErrors: {
        title: "Escribí el nombre del producto.",
        price: expect.any(String),
        stock: expect.any(String),
      },
    });
    expect(update).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
    for (const input of [null, undefined, "x", 3, []]) {
      expect((await updateProduct(input)).ok).toBe(false);
    }
  });

  it("avisa si el producto ya no existe y no escribe nada", async () => {
    getAdminProductById.mockResolvedValue(null);
    const result = await updateProduct(valid);
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("ya no existe") });
    expect(update).not.toHaveBeenCalled();
  });

  it("guarda nombre, descripción, categoría, publicación y precio en centavos", async () => {
    await expect(updateProduct({ ...valid, category: "hilos", published: false })).rejects.toThrow(
      "NEXT_REDIRECT:/admin/productos?editado=1",
    );
    expect(set).toHaveBeenCalledWith({
      title: "Lana merino",
      description: "Suave",
      priceCents: 160050,
      category: "hilos",
      published: false,
      imageUrl: "/images/products/lanas.svg",
    });
    expect(where).toHaveBeenCalledTimes(1);
  });

  it("no pisa el stock si no se lo tocó en el formulario (una venta no se deshace)", async () => {
    await expect(updateProduct(valid)).rejects.toThrow("NEXT_REDIRECT");
    expect(set.mock.calls[0][0]).not.toHaveProperty("stock");
  });

  it("escribe el stock cuando se lo cambió", async () => {
    await expect(updateProduct({ ...valid, stock: "35" })).rejects.toThrow("NEXT_REDIRECT");
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ stock: 35 }));
  });

  it("refresca la tienda, el producto y la lista", async () => {
    await expect(updateProduct(valid)).rejects.toThrow("NEXT_REDIRECT");
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/category/[category]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/item/firestore-1");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/productos");
  });

  describe("foto", () => {
    it("sin cambios en la foto no la verifica ni borra nada", async () => {
      await expect(updateProduct(valid)).rejects.toThrow("NEXT_REDIRECT");
      expect(verifyUploadedImage).not.toHaveBeenCalled();
      expect(deleteProductImage).not.toHaveBeenCalled();
    });

    it("al reemplazarla verifica la nueva, guarda y borra la anterior", async () => {
      getAdminProductById.mockResolvedValue({ ...current, imageUrl: OLD_PHOTO });
      await expect(updateProduct({ ...valid, imageUrl: NEW_PHOTO })).rejects.toThrow(
        "NEXT_REDIRECT",
      );
      expect(verifyUploadedImage).toHaveBeenCalledWith(NEW_PHOTO);
      expect(set).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: NEW_PHOTO }));
      expect(deleteProductImage).toHaveBeenCalledWith(OLD_PHOTO);
    });

    it("la foto anterior se borra recién después de guardar", async () => {
      getAdminProductById.mockResolvedValue({ ...current, imageUrl: OLD_PHOTO });
      const order: string[] = [];
      where.mockImplementation(async () => void order.push("guardar"));
      deleteProductImage.mockImplementation(async () => void order.push("borrar"));
      await expect(updateProduct({ ...valid, imageUrl: NEW_PHOTO })).rejects.toThrow(
        "NEXT_REDIRECT",
      );
      expect(order).toEqual(["guardar", "borrar"]);
    });

    it("al reemplazar una imagen local de public/ le pide el borrado, que la ignora", async () => {
      // `deleteProductImage` descarta todo lo que no sea una subida nuestra (ver storage.test.ts).
      await expect(updateProduct({ ...valid, imageUrl: NEW_PHOTO })).rejects.toThrow(
        "NEXT_REDIRECT",
      );
      expect(deleteProductImage).toHaveBeenCalledWith("/images/products/lanas.svg");
    });

    it("al quitarla deja la imagen genérica y borra la anterior", async () => {
      getAdminProductById.mockResolvedValue({ ...current, imageUrl: OLD_PHOTO });
      await expect(updateProduct({ ...valid, imageUrl: "" })).rejects.toThrow("NEXT_REDIRECT");
      expect(verifyUploadedImage).not.toHaveBeenCalled();
      expect(set).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: FALLBACK }));
      expect(deleteProductImage).toHaveBeenCalledWith(OLD_PHOTO);
    });

    it("si la foto nueva no pasa la verificación no guarda nada ni borra la anterior", async () => {
      getAdminProductById.mockResolvedValue({ ...current, imageUrl: OLD_PHOTO });
      verifyUploadedImage.mockResolvedValue("El archivo no es una imagen válida. Elegí otra foto.");
      const result = await updateProduct({ ...valid, imageUrl: NEW_PHOTO });
      expect(result).toMatchObject({
        ok: false,
        fieldErrors: { imageUrl: "El archivo no es una imagen válida. Elegí otra foto." },
      });
      expect(update).not.toHaveBeenCalled();
      expect(deleteProductImage).not.toHaveBeenCalled();
    });

    it("si falla la base conserva la foto anterior y descarta la nueva", async () => {
      getAdminProductById.mockResolvedValue({ ...current, imageUrl: OLD_PHOTO });
      where.mockRejectedValue(new Error("db caída"));
      const result = await updateProduct({ ...valid, imageUrl: NEW_PHOTO });
      expect(result).toMatchObject({ ok: false, message: expect.stringContaining("No pudimos") });
      expect(deleteProductImage).toHaveBeenCalledTimes(1);
      expect(deleteProductImage).toHaveBeenCalledWith(NEW_PHOTO);
      expect(redirect).not.toHaveBeenCalled();
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it("no borra una foto nueva que ya usa otro producto", async () => {
      limit.mockResolvedValue([{ id: "otro" }]);
      await updateProduct({ ...valid, imageUrl: NEW_PHOTO, title: "" });
      expect(deleteProductImage).not.toHaveBeenCalled();
    });

    it("si falla el borrado de la foto anterior igual guarda y vuelve a la lista", async () => {
      getAdminProductById.mockResolvedValue({ ...current, imageUrl: OLD_PHOTO });
      deleteProductImage.mockRejectedValue(new Error("blob caído"));
      await expect(updateProduct({ ...valid, imageUrl: NEW_PHOTO })).rejects.toThrow(
        "NEXT_REDIRECT:/admin/productos?editado=1",
      );
    });
  });
});
