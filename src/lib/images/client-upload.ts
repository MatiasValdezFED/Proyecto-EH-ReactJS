"use client";

import { upload } from "@vercel/blob/client";
import {
  SIGNATURE_BYTES,
  buildImagePathname,
  detectImageType,
  validateImage,
  type ImageMime,
} from "@/lib/images/validation";

/** Ruta que emite el permiso de subida (solo para administradoras). */
export const IMAGE_UPLOAD_ROUTE = "/api/admin/images";

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Revisa la foto en el navegador (para avisar rápido) y la sube directo al almacenamiento.
 * No reemplaza la validación del servidor: ahí se vuelve a comprobar antes de guardar el producto.
 */
export async function uploadProductImage(file: File): Promise<UploadResult> {
  const head = new Uint8Array(await file.slice(0, SIGNATURE_BYTES).arrayBuffer());
  const error = validateImage(file, head);
  if (error) return { ok: false, error };

  const type = detectImageType(head) as ImageMime;
  try {
    const blob = await upload(buildImagePathname(type), file, {
      access: "public",
      handleUploadUrl: IMAGE_UPLOAD_ROUTE,
      contentType: type,
    });
    return { ok: true, url: blob.url };
  } catch {
    return { ok: false, error: "No se pudo subir la imagen. Revisá tu conexión y probá de nuevo." };
  }
}
