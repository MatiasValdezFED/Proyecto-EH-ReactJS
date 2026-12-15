import "server-only";
import { del, head } from "@vercel/blob";
import { requireAdmin } from "@/lib/session";
import {
  IMAGE_ERRORS,
  SIGNATURE_BYTES,
  isImagePathname,
  validateImage,
} from "@/lib/images/validation";

/** Hosts de Vercel Blob público: `<id-del-store>.public.blob.vercel-storage.com`. */
const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

/**
 * `true` si la URL apunta a una foto que subimos nosotros: HTTPS, host de nuestro Blob público y
 * nombre `products/<uuid>.<ext>`. Las imágenes locales de `public/images/products/` y cualquier URL
 * ajena dan `false`, así que nunca se borran ni se aceptan como imagen de un producto.
 */
export function isOwnedImageUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    url.hostname.endsWith(BLOB_HOST_SUFFIX) &&
    url.username === "" &&
    url.password === "" &&
    url.search === "" &&
    isImagePathname(decodeURIComponent(url.pathname.slice(1)))
  );
}

/**
 * Revisa en el servidor una imagen ya subida desde el navegador: tamaño, tipo y **firma real** de
 * sus primeros bytes. Si no pasa, la borra del almacenamiento. Devuelve el mensaje de error o
 * `null` si está bien. Hay que llamarla antes de guardar la URL en un producto.
 */
export async function verifyUploadedImage(url: string): Promise<string | null> {
  await requireAdmin();
  if (!isOwnedImageUrl(url)) return IMAGE_ERRORS.pathname;

  try {
    const meta = await head(url);
    const response = await fetch(url, { headers: { Range: `bytes=0-${SIGNATURE_BYTES - 1}` } });
    if (!response.ok) throw new Error(`No se pudo leer la imagen (${response.status}).`);
    const bytes = new Uint8Array(await response.arrayBuffer()).slice(0, SIGNATURE_BYTES);

    const error = validateImage({ type: meta.contentType, size: meta.size }, bytes);
    if (error) {
      await del(url);
      return error;
    }
    return null;
  } catch {
    // No se pudo comprobar: no se confía en el archivo.
    await del(url).catch(() => undefined);
    return IMAGE_ERRORS.signature;
  }
}

/**
 * Borra una foto subida (al reemplazarla o al eliminar el producto). Ignora todo lo que no sea una
 * foto nuestra, en especial las imágenes locales de `public/images/products/`.
 */
export async function deleteProductImage(url: string | null | undefined): Promise<void> {
  await requireAdmin();
  if (!url || !isOwnedImageUrl(url)) return;
  await del(url);
}
