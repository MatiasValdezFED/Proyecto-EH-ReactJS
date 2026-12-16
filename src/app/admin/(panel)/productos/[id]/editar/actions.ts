"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ADMIN_PRODUCTS_PATH, PRODUCT_UPDATED_PARAM } from "@/lib/admin-paths";
import { getAdminProductById } from "@/lib/admin-products";
import { deleteProductImage, verifyUploadedImage } from "@/lib/images/storage";
import { FALLBACK_IMAGE_URL } from "@/lib/images/validation";
import { requireAdmin } from "@/lib/session";
import { parseProductUpdate, type ProductFieldErrors } from "@/lib/validation/product";

/** Solo se devuelve cuando algo falla: si se guarda, la acción redirige a la lista. */
export type UpdateProductResult = {
  ok: false;
  message: string;
  fieldErrors?: ProductFieldErrors;
};

const GENERIC_ERROR_MESSAGE =
  "No pudimos guardar los cambios. Revisá tu conexión e intentá de nuevo en unos minutos.";
const NOT_FOUND_MESSAGE = "Este producto ya no existe. Volvé a la lista.";

/**
 * Borra la foto recién subida si los cambios no se guardan, salvo que algún producto ya la use
 * (el cliente la manda, así que no se confía en que sea una foto huérfana).
 */
async function discardUploadedImage(input: unknown, keep: string | null): Promise<void> {
  const url = (input as { imageUrl?: unknown } | null)?.imageUrl;
  if (typeof url !== "string" || !url || url === keep) return;
  try {
    const [inUse] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.imageUrl, url))
      .limit(1);
    if (!inUse) await deleteProductImage(url);
  } catch (error) {
    console.error("updateProduct: no se pudo borrar la imagen sobrante", error);
  }
}

/**
 * Guarda los cambios de un producto existente. Orden: `requireAdmin()` → validar con Zod → leer el
 * producto actual → si cambió la foto, comprobar la nueva → actualizar → borrar la foto anterior →
 * refrescar la tienda y el panel → volver a la lista con el aviso.
 *
 * - **Foto:** el servidor decide qué cambió comparando con lo guardado, no con lo que diga el
 *   cliente. Solo se borra la foto anterior si era una subida nuestra (`deleteProductImage` ignora las
 *   locales de `public/`), y recién después de guardar.
 * - **Stock:** solo se escribe si se lo cambió en el formulario (`stock !== originalStock`). Si se
 *   dejó igual, no se toca la columna, para no deshacer una venta que entró mientras el formulario
 *   estaba abierto.
 * - Cambiar el precio no altera los pedidos anteriores: `order_items` guarda `unitPriceCents`.
 */
export async function updateProduct(input: unknown): Promise<UpdateProductResult> {
  await requireAdmin();

  const parsed = parseProductUpdate(input);
  if (!parsed.ok) {
    await discardUploadedImage(input, null);
    return { ok: false, message: "Revisá los datos del formulario.", fieldErrors: parsed.errors };
  }
  const product = parsed.data;

  const current = await getAdminProductById(product.id);
  if (!current) {
    await discardUploadedImage(input, null);
    return { ok: false, message: NOT_FOUND_MESSAGE };
  }

  const nextImage = product.imageUrl ?? FALLBACK_IMAGE_URL;
  const imageChanged = nextImage !== current.imageUrl;
  if (imageChanged && nextImage !== FALLBACK_IMAGE_URL) {
    const imageError = await verifyUploadedImage(nextImage);
    if (imageError) {
      return { ok: false, message: imageError, fieldErrors: { imageUrl: imageError } };
    }
  }

  try {
    await db
      .update(products)
      .set({
        title: product.title,
        description: product.description,
        priceCents: product.priceCents,
        category: product.category,
        published: product.published,
        imageUrl: nextImage,
        ...(product.stock === product.originalStock ? {} : { stock: product.stock }),
      })
      .where(eq(products.id, product.id));
  } catch (error) {
    console.error("updateProduct: no se pudo guardar el producto", error);
    if (imageChanged) await discardUploadedImage(input, current.imageUrl);
    return { ok: false, message: GENERIC_ERROR_MESSAGE };
  }

  // Ya guardado: la foto anterior sobra. Un fallo al borrarla no debe deshacer ni ocultar el éxito.
  if (imageChanged) {
    try {
      await deleteProductImage(current.imageUrl);
    } catch (error) {
      console.error("updateProduct: no se pudo borrar la foto anterior", error);
    }
  }

  revalidatePath("/");
  revalidatePath("/category/[category]", "page");
  revalidatePath(`/item/${product.id}`);
  revalidatePath(ADMIN_PRODUCTS_PATH);
  // `redirect` lanza una excepción: va fuera de cualquier try/catch.
  redirect(`${ADMIN_PRODUCTS_PATH}?${PRODUCT_UPDATED_PARAM}=1`);
}
