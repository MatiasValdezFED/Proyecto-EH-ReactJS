import { beforeEach, describe, expect, it, vi } from "vitest";
import { IMAGE_ERRORS } from "@/lib/images/validation";

vi.mock("server-only", () => ({}));

const requireAdmin = vi.fn();
const del = vi.fn();
const head = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@vercel/blob", () => ({
  del: (...args: unknown[]) => del(...args),
  head: (...args: unknown[]) => head(...args),
}));

import { deleteProductImage, isOwnedImageUrl, verifyUploadedImage } from "@/lib/images/storage";

const ID = "123e4567-e89b-42d3-a456-426614174000";
const URL_OK = `https://abc123.public.blob.vercel-storage.com/products/${ID}.png`;
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d];
const EXE = [0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0];

const respondWith = (bytes: number[], ok = true) =>
  vi.fn().mockResolvedValue({
    ok,
    status: ok ? 206 : 500,
    arrayBuffer: async () => Uint8Array.from(bytes).buffer,
  });

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  del.mockResolvedValue(undefined);
  head.mockResolvedValue({ size: 2048, contentType: "image/png" });
  vi.stubGlobal("fetch", respondWith(PNG));
});

describe("isOwnedImageUrl", () => {
  it("acepta solo fotos de nuestro Blob público con el nombre generado", () => {
    expect(isOwnedImageUrl(URL_OK)).toBe(true);
  });

  it("rechaza las imágenes locales y las URLs ajenas", () => {
    for (const url of [
      "/images/products/lanas.svg",
      "/images/products/fallback.svg",
      `http://abc123.public.blob.vercel-storage.com/products/${ID}.png`,
      `https://evil.example.com/products/${ID}.png`,
      `https://public.blob.vercel-storage.com.evil.com/products/${ID}.png`,
      `https://abc123.public.blob.vercel-storage.com/products/foto.png`,
      `https://abc123.public.blob.vercel-storage.com/products/${ID}.png?x=1`,
      `https://user:pass@abc123.public.blob.vercel-storage.com/products/${ID}.png`,
      "not a url",
      "",
    ]) {
      expect(isOwnedImageUrl(url), url).toBe(false);
    }
  });
});

describe("verifyUploadedImage", () => {
  it("rechaza a un no-admin sin tocar el almacenamiento", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(verifyUploadedImage(URL_OK)).rejects.toThrow();
    expect(head).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });

  it("acepta una imagen válida y no la borra", async () => {
    await expect(verifyUploadedImage(URL_OK)).resolves.toBeNull();
    expect(del).not.toHaveBeenCalled();
  });

  it("rechaza una URL que no es nuestra sin consultarla", async () => {
    const error = await verifyUploadedImage("https://evil.example.com/a.png");
    expect(error).toBe(IMAGE_ERRORS.pathname);
    expect(fetch).not.toHaveBeenCalled();
    expect(del).not.toHaveBeenCalled();
  });

  it("borra y rechaza un archivo cuya firma no es de imagen (extensión falsa)", async () => {
    vi.stubGlobal("fetch", respondWith(EXE));
    await expect(verifyUploadedImage(URL_OK)).resolves.toBe(IMAGE_ERRORS.signature);
    expect(del).toHaveBeenCalledWith(URL_OK);
  });

  it("borra y rechaza una imagen que supera los 5 MB", async () => {
    head.mockResolvedValue({ size: 6 * 1024 * 1024, contentType: "image/png" });
    await expect(verifyUploadedImage(URL_OK)).resolves.toBe(IMAGE_ERRORS.size);
    expect(del).toHaveBeenCalledWith(URL_OK);
  });

  it("si no puede leer el archivo, no lo da por bueno y lo borra", async () => {
    vi.stubGlobal("fetch", respondWith([], false));
    await expect(verifyUploadedImage(URL_OK)).resolves.toBe(IMAGE_ERRORS.signature);
    expect(del).toHaveBeenCalledWith(URL_OK);
  });
});

describe("deleteProductImage", () => {
  it("rechaza a un no-admin", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(deleteProductImage(URL_OK)).rejects.toThrow();
    expect(del).not.toHaveBeenCalled();
  });

  it("borra una foto subida", async () => {
    await deleteProductImage(URL_OK);
    expect(del).toHaveBeenCalledWith(URL_OK);
  });

  it("nunca toca las imágenes locales ni las ajenas ni los valores vacíos", async () => {
    await deleteProductImage("/images/products/lanas.svg");
    await deleteProductImage("https://evil.example.com/products/x.png");
    await deleteProductImage(null);
    await deleteProductImage(undefined);
    expect(del).not.toHaveBeenCalled();
  });
});
