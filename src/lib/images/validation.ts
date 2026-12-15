/**
 * Validación de imágenes de productos (EH-69). Es lógica pura, sin red ni `server-only`: la usan el
 * servidor (que es quien decide) y el navegador (para avisar antes de subir una foto inválida).
 */

/** Tipos permitidos y la extensión con la que se guardan. */
export const IMAGE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type ImageMime = keyof typeof IMAGE_EXTENSIONS;
export type ImageExtension = (typeof IMAGE_EXTENSIONS)[ImageMime];

export const ALLOWED_IMAGE_TYPES = Object.keys(IMAGE_EXTENSIONS) as ImageMime[];

/** Tamaño máximo de una imagen: 5 MB. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** Cuántos bytes iniciales alcanzan para reconocer la firma de cualquiera de los formatos. */
export const SIGNATURE_BYTES = 12;

/** Imagen local que queda cuando un producto no tiene foto (y que `ProductImage` usa si una no carga). */
export const FALLBACK_IMAGE_URL = "/images/products/fallback.svg";

/** Carpeta del almacenamiento donde van las fotos de productos. */
export const IMAGE_FOLDER = "products";

export const IMAGE_ERRORS = {
  type: "La imagen tiene que ser JPEG, PNG o WebP.",
  size: "La imagen pesa más de 5 MB. Probá con una más liviana.",
  empty: "El archivo está vacío.",
  signature: "El archivo no es una imagen válida. Elegí otra foto.",
  pathname: "El nombre de la imagen no es válido.",
} as const;

const startsWith = (bytes: Uint8Array, signature: readonly number[], offset = 0) =>
  signature.every((byte, i) => bytes[offset + i] === byte);

/**
 * Reconoce el formato por la **firma real** del archivo (sus primeros bytes), no por el tipo MIME
 * ni la extensión que declare el cliente, que son datos que cualquiera puede falsear.
 */
export function detectImageType(bytes: Uint8Array): ImageMime | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  // WebP es un contenedor RIFF: "RIFF" + tamaño (4 bytes) + "WEBP".
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }
  return null;
}

export function isAllowedImageType(type: string): type is ImageMime {
  return Object.hasOwn(IMAGE_EXTENSIONS, type);
}

/** Revisa lo que se sabe sin leer el archivo: tipo declarado y tamaño. Devuelve el error o `null`. */
export function validateImageMeta(meta: { type: string; size: number }): string | null {
  if (!isAllowedImageType(meta.type)) return IMAGE_ERRORS.type;
  if (meta.size <= 0) return IMAGE_ERRORS.empty;
  if (meta.size > MAX_IMAGE_BYTES) return IMAGE_ERRORS.size;
  return null;
}

/**
 * Validación completa: tipo declarado, tamaño y firma real, que además tiene que coincidir con el
 * tipo declarado (un `.png` con contenido JPEG se rechaza). `head` son los primeros bytes.
 */
export function validateImage(
  file: { type: string; size: number },
  head: Uint8Array,
): string | null {
  const metaError = validateImageMeta(file);
  if (metaError) return metaError;
  const detected = detectImageType(head);
  return detected === file.type ? null : IMAGE_ERRORS.signature;
}

/** Nombre generado en el servidor o el cliente: UUID + extensión; nunca el del archivo original. */
export function buildImagePathname(type: ImageMime, id: string = crypto.randomUUID()): string {
  return `${IMAGE_FOLDER}/${id}.${IMAGE_EXTENSIONS[type]}`;
}

const PATHNAME_PATTERN = new RegExp(
  `^${IMAGE_FOLDER}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$`,
);

/** `true` si el nombre tiene exactamente la forma que generamos: `products/<uuid>.<jpg|png|webp>`. */
export function isImagePathname(pathname: string): boolean {
  return PATHNAME_PATTERN.test(pathname);
}

/** Tipo MIME que corresponde a la extensión de un nombre válido, o `null` si el nombre no es válido. */
export function mimeFromPathname(pathname: string): ImageMime | null {
  if (!isImagePathname(pathname)) return null;
  const extension = pathname.slice(pathname.lastIndexOf(".") + 1);
  const entry = Object.entries(IMAGE_EXTENSIONS).find(([, ext]) => ext === extension);
  return (entry?.[0] as ImageMime | undefined) ?? null;
}
