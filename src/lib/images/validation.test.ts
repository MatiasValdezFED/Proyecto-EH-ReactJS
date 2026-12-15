import { describe, expect, it } from "vitest";
import {
  IMAGE_ERRORS,
  MAX_IMAGE_BYTES,
  buildImagePathname,
  detectImageType,
  isImagePathname,
  mimeFromPathname,
  validateImage,
  validateImageMeta,
} from "@/lib/images/validation";

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
// Un ejecutable disfrazado: empieza con "MZ".
const EXE = Uint8Array.from([0x4d, 0x5a, 0x90, 0, 3, 0, 0, 0, 4, 0, 0, 0]);
// "RIFF" pero de un WAV, no de un WebP.
const WAV = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45]);

describe("detectImageType", () => {
  it("reconoce JPEG, PNG y WebP por su firma", () => {
    expect(detectImageType(JPEG)).toBe("image/jpeg");
    expect(detectImageType(PNG)).toBe("image/png");
    expect(detectImageType(WEBP)).toBe("image/webp");
  });

  it("rechaza lo que no es una imagen permitida", () => {
    expect(detectImageType(EXE)).toBeNull();
    expect(detectImageType(WAV)).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
    expect(detectImageType(Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBeNull(); // GIF
  });
});

describe("validateImageMeta", () => {
  it("acepta un tipo permitido de tamaño razonable", () => {
    expect(validateImageMeta({ type: "image/png", size: 1024 })).toBeNull();
    expect(validateImageMeta({ type: "image/webp", size: MAX_IMAGE_BYTES })).toBeNull();
  });

  it("rechaza tipos no permitidos", () => {
    for (const type of ["image/gif", "image/svg+xml", "application/pdf", "text/html", ""]) {
      expect(validateImageMeta({ type, size: 1024 })).toBe(IMAGE_ERRORS.type);
    }
  });

  it("rechaza un tipo que solo existe en el prototipo del objeto", () => {
    expect(validateImageMeta({ type: "toString", size: 1024 })).toBe(IMAGE_ERRORS.type);
    expect(validateImageMeta({ type: "__proto__", size: 1024 })).toBe(IMAGE_ERRORS.type);
  });

  it("rechaza archivos vacíos o de más de 5 MB", () => {
    expect(validateImageMeta({ type: "image/png", size: 0 })).toBe(IMAGE_ERRORS.empty);
    expect(validateImageMeta({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).toBe(
      IMAGE_ERRORS.size,
    );
  });
});

describe("validateImage (firma real)", () => {
  it("acepta cuando la firma coincide con el tipo declarado", () => {
    expect(validateImage({ type: "image/jpeg", size: 100 }, JPEG)).toBeNull();
    expect(validateImage({ type: "image/png", size: 100 }, PNG)).toBeNull();
    expect(validateImage({ type: "image/webp", size: 100 }, WEBP)).toBeNull();
  });

  it("rechaza un archivo con extensión o tipo falso", () => {
    // Un ejecutable que se declara como PNG.
    expect(validateImage({ type: "image/png", size: 100 }, EXE)).toBe(IMAGE_ERRORS.signature);
    // Un JPEG declarado como PNG.
    expect(validateImage({ type: "image/png", size: 100 }, JPEG)).toBe(IMAGE_ERRORS.signature);
    expect(validateImage({ type: "image/webp", size: 100 }, WAV)).toBe(IMAGE_ERRORS.signature);
  });

  it("rechaza el tamaño excedido antes de mirar la firma", () => {
    expect(validateImage({ type: "image/png", size: MAX_IMAGE_BYTES + 1 }, PNG)).toBe(
      IMAGE_ERRORS.size,
    );
  });
});

describe("nombres de archivo", () => {
  const id = "123e4567-e89b-42d3-a456-426614174000";

  it("genera un nombre con UUID y la extensión del tipo, nunca el del archivo", () => {
    expect(buildImagePathname("image/jpeg", id)).toBe(`products/${id}.jpg`);
    expect(buildImagePathname("image/png", id)).toBe(`products/${id}.png`);
    expect(buildImagePathname("image/webp", id)).toBe(`products/${id}.webp`);
    expect(isImagePathname(buildImagePathname("image/png"))).toBe(true);
  });

  it("solo acepta nombres con la forma exacta que generamos", () => {
    expect(isImagePathname(`products/${id}.png`)).toBe(true);
    for (const bad of [
      "products/foto.png",
      `products/${id}.gif`,
      `products/${id}.png.exe`,
      `products/${id}.PNG`,
      `other/${id}.png`,
      `products/../${id}.png`,
      `/products/${id}.png`,
      `products/sub/${id}.png`,
      `products/${id}.png\n`,
      "",
    ]) {
      expect(isImagePathname(bad), bad).toBe(false);
    }
  });

  it("deduce el tipo MIME de la extensión de un nombre válido", () => {
    expect(mimeFromPathname(`products/${id}.jpg`)).toBe("image/jpeg");
    expect(mimeFromPathname(`products/${id}.png`)).toBe("image/png");
    expect(mimeFromPathname(`products/${id}.webp`)).toBe("image/webp");
    expect(mimeFromPathname("products/foto.png")).toBeNull();
  });
});
