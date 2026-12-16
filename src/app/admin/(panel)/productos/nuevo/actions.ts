"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ADMIN_PRODUCTS_PATH, PRODUCT_CREATED_PARAM } from "@/lib/admin-paths";
import { deleteProductImage, verifyUploadedImage } from "@/lib/images/storage";
import { FALLBACK_IMAGE_URL } from "@/lib/images/validation";
import { requireAdmin } from "@/lib/session";
import { parseProductInput, type ProductFieldErrors } from "@/lib/validation/product";

/** Solo se devuelve cuando algo falla: si el producto se guarda, la acción redirige a la lista. */
export type CreateProductResult = {
  ok: false;
  message: string;
  fieldErrors?: ProductFieldErrors;
};

const GENERIC_ERROR_MESSAGE =
  "No pudimos guardar el producto. Revisá tu conexión e intentá de nuevo en unos minutos.";

/**
 * Borra la foto recién subida cuando el producto no se guarda, salvo que otro producto ya la use
 * (el id llega del cliente, así que no se confía en que sea una foto huérfana).
 */
async function discardUploadedImage(input: unknown): Promise<void> {
  const url = (input as { imageUrl?: unknown } | null)?.imageUrl;
  if (typeof url !== "string" || !url) return;
  try {
    const [inUse] = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.imageUrl, url))
      .limit(1);
    if (!inUse) await deleteProductImage(url);
  } catch (error) {
    console.error("createProduct: no se pudo borrar la imagen sobrante", error);
  }
}

/**
 * Carga un producto nuevo desde el panel. Orden: `requireAdmin()` → validar con Zod (nada de lo que
 * manda el cliente se da por bueno) → comprobar la foto en el almacenamiento → insertar → refrescar
 * la tienda y la lista → volver a la lista con el aviso.
 *
 * El `id` lo genera el formulario (`crypto.randomUUID()`) y el insert ignora un id repetido: un doble
 * clic o un reintento no crea el producto dos veces.
 */
export async function createProduct(input: unknown): Promise<CreateProductResult> {
  await requireAdmin();

  const parsed = parseProductInput(input);
  if (!parsed.ok) {
    await discardUploadedImage(input);
    return { ok: false, message: "Revisá los datos del formulario.", fieldErrors: parsed.errors };
  }
  const product = parsed.data;

  if (product.imageUrl) {
    const imageError = await verifyUploadedImage(product.imageUrl);
    if (imageError) {
      return { ok: false, message: imageError, fieldErrors: { imageUrl: imageError } };
    }
  }

  try {
    await db
      .insert(products)
      .values({
        id: product.id,
        title: product.title,
        description: product.description,
        priceCents: product.priceCents,
        stock: product.stock,
        imageUrl: product.imageUrl ?? FALLBACK_IMAGE_URL,
        category: product.category,
        published: product.published,
      })
      .onConflictDoNothing({ target: products.id });
  } catch (error) {
    console.error("createProduct: no se pudo guardar el producto", error);
    await discardUploadedImage(input);
    return { ok: false, message: GENERIC_ERROR_MESSAGE };
  }

  revalidatePath("/");
  revalidatePath("/category/[category]", "page");
  revalidatePath(ADMIN_PRODUCTS_PATH);
  // `redirect` lanza una excepción: va fuera de cualquier try/catch.
  redirect(`${ADMIN_PRODUCTS_PATH}?${PRODUCT_CREATED_PARAM}=1`);
}
