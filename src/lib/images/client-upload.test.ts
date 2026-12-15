import { beforeEach, describe, expect, it, vi } from "vitest";
import { IMAGE_ERRORS, MAX_IMAGE_BYTES } from "@/lib/images/validation";

const upload = vi.fn();
vi.mock("@vercel/blob/client", () => ({ upload: (...args: unknown[]) => upload(...args) }));

import { IMAGE_UPLOAD_ROUTE, uploadProductImage } from "@/lib/images/client-upload";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const EXE = Uint8Array.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0]);
const file = (bytes: Uint8Array<ArrayBuffer>, name: string, type: string) =>
  new File([bytes], name, { type });

beforeEach(() => {
  vi.clearAllMocks();
  upload.mockResolvedValue({ url: "https://abc.public.blob.vercel-storage.com/products/x.png" });
});

describe("uploadProductImage", () => {
  it("sube una imagen válida con un nombre generado, no el del archivo", async () => {
    const result = await uploadProductImage(file(PNG, "Mi Foto (1).png", "image/png"));
    expect(result).toEqual({ ok: true, url: expect.stringContaining("products/") });
    const [pathname, , options] = upload.mock.calls[0];
    expect(pathname).toMatch(/^products\/[0-9a-f-]{36}\.png$/);
    expect(options).toMatchObject({
      access: "public",
      handleUploadUrl: IMAGE_UPLOAD_ROUTE,
      contentType: "image/png",
    });
  });

  it("rechaza un archivo con extensión falsa sin subirlo", async () => {
    const result = await uploadProductImage(file(EXE, "virus.png", "image/png"));
    expect(result).toEqual({ ok: false, error: IMAGE_ERRORS.signature });
    expect(upload).not.toHaveBeenCalled();
  });

  it("rechaza un tipo no permitido y uno demasiado grande sin subirlos", async () => {
    expect(await uploadProductImage(file(PNG, "a.gif", "image/gif"))).toEqual({
      ok: false,
      error: IMAGE_ERRORS.type,
    });
    const big = new File([PNG], "grande.png", { type: "image/png" });
    Object.defineProperty(big, "size", { value: MAX_IMAGE_BYTES + 1 });
    expect(await uploadProductImage(big)).toEqual({ ok: false, error: IMAGE_ERRORS.size });
    expect(upload).not.toHaveBeenCalled();
  });

  it("avisa con un mensaje claro si falla la subida", async () => {
    upload.mockRejectedValue(new Error("network"));
    const result = await uploadProductImage(file(PNG, "a.png", "image/png"));
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("No se pudo subir") });
  });
});
