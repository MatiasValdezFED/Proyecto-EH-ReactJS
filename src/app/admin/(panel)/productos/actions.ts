"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ADMIN_PRODUCTS_PATH } from "@/lib/admin-paths";
import { requireAdmin } from "@/lib/session";
import { deleteProductImage } from "@/lib/images/storage";
import {
  PRODUCT_STOCK_MAX,
  productIdSchema,
  publishedChangeSchema,
  stockAdjustSchema,
} from "@/lib/validation/product";

export type AdjustStockResult = { ok: true; stock: number } | { ok: false; message: string };

const INVALID_MESSAGE = "No pudimos ajustar el stock: el valor no es válido.";
const NOT_FOUND_MESSAGE = "Este producto ya no existe. Recargá la lista.";
const GENERIC_ERROR_MESSAGE = "No pudimos ajustar el stock. Probá de nuevo en unos instantes.";

/**
 * Ajuste rápido de stock desde la lista (EH-73): suma o resta unidades (`delta`) o fija un valor
 * (`value`). Todo en **una sola sentencia** `UPDATE ... RETURNING`:
 *
 * - `stock = GREATEST(0, LEAST(tope, stock + delta))` se calcula en la base con el valor que hay en ese
 *   momento. No se lee y se vuelve a escribir (otra sesión podría haber cambiado el stock en el medio),
 *   así que un ajuste no pisa una compra simultánea: `createOrder` bloquea la fila con `FOR UPDATE` y
 *   este `UPDATE` espera su turno sobre la misma fila.
 * - El stock nunca queda negativo (`GREATEST(0, …)`, además del `CHECK` de la tabla).
 *
 * Verifica la sesión de administradora antes de tocar la base.
 */
export async function adjustStock(input: unknown): Promise<AdjustStockResult> {
  await requireAdmin();

  const parsed = stockAdjustSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: INVALID_MESSAGE };
  const { id, change } = parsed.data;

  const nextStock =
    change.kind === "delta"
      ? sql`GREATEST(0, LEAST(${PRODUCT_STOCK_MAX}, ${products.stock} + ${change.delta}))`
      : sql`${change.value}`;

  try {
    const [row] = await db
      .update(products)
      .set({ stock: nextStock })
      .where(eq(products.id, id))
      .returning({ stock: products.stock });
    if (!row) return { ok: false, message: NOT_FOUND_MESSAGE };

    revalidatePath("/");
    revalidatePath("/category/[category]", "page");
    revalidatePath(`/item/${id}`);
    revalidatePath(ADMIN_PRODUCTS_PATH);
    return { ok: true, stock: row.stock };
  } catch (error) {
    console.error("adjustStock: no se pudo ajustar el stock", error);
    return { ok: false, message: GENERIC_ERROR_MESSAGE };
  }
}

/** Refresca la tienda (portada, categorías y el detalle del producto) y la lista del panel. */
function revalidateCatalog(id: string) {
  revalidatePath("/");
  revalidatePath("/category/[category]", "page");
  revalidatePath(`/item/${id}`);
  revalidatePath(ADMIN_PRODUCTS_PATH);
}

export type SetPublishedResult = { ok: true; published: boolean } | { ok: false; message: string };

const PUBLISH_ERROR_MESSAGE = "No pudimos cambiar el estado del producto. Probá de nuevo.";

/**
 * Oculta o vuelve a mostrar un producto en la tienda (EH-74). Ocultar es la forma segura de retirar
 * un producto de la venta: los pedidos viejos lo siguen apuntando. Verifica la sesión de
 * administradora antes de tocar la base y refresca la tienda para que el cambio se vea al instante.
 */
export async function setProductPublished(input: unknown): Promise<SetPublishedResult> {
  await requireAdmin();

  const parsed = publishedChangeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: PUBLISH_ERROR_MESSAGE };
  const { id, published } = parsed.data;

  try {
    const [row] = await db
      .update(products)
      .set({ published })
      .where(eq(products.id, id))
      .returning({ published: products.published });
    if (!row) return { ok: false, message: NOT_FOUND_MESSAGE };
    revalidateCatalog(id);
    return { ok: true, published: row.published };
  } catch (error) {
    console.error("setProductPublished: no se pudo cambiar el estado", error);
    return { ok: false, message: PUBLISH_ERROR_MESSAGE };
  }
}

export type DeleteProductResult =
  | { ok: true }
  /** El producto está en pedidos: no se puede eliminar, pero sí ocultar. */
  | { ok: false; reason: "has-orders"; message: string }
  | { ok: false; reason: "error"; message: string };

const HAS_ORDERS_MESSAGE =
  "Este producto aparece en pedidos que ya se hicieron, así que no se puede eliminar. Podés ocultarlo para que deje de verse en la tienda.";
const DELETE_ERROR_MESSAGE = "No pudimos eliminar el producto. Probá de nuevo en unos instantes.";

/** Código de Postgres de una violación de clave foránea. */
const FOREIGN_KEY_VIOLATION = "23503";

/** `true` si el error (o su causa: Drizzle envuelve el del driver) es una violación de clave foránea. */
function isForeignKeyViolation(error: unknown): boolean {
  for (let current = error, depth = 0; current && depth < 4; depth++) {
    if ((current as { code?: unknown }).code === FOREIGN_KEY_VIOLATION) return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

/**
 * Elimina un producto que nunca se pidió (EH-74). Un solo `DELETE ... RETURNING`: si el producto
 * aparece en `order_items`, la clave foránea lo rechaza y no se borra nada (ni siquiera si el pedido
 * entró un instante antes), así que nunca queda un pedido apuntando a un producto borrado. En ese
 * caso se devuelve `has-orders` para ofrecer ocultarlo.
 *
 * Ya borrado el producto, se elimina su foto del almacenamiento, salvo que sea una imagen local o la
 * use otro producto; un fallo al borrarla no deshace ni oculta el éxito.
 */
export async function deleteProduct(input: unknown): Promise<DeleteProductResult> {
  await requireAdmin();

  const parsed = productIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: "error", message: DELETE_ERROR_MESSAGE };
  const { id } = parsed.data;

  let imageUrl: string;
  try {
    const [row] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ imageUrl: products.imageUrl });
    if (!row) return { ok: false, reason: "error", message: NOT_FOUND_MESSAGE };
    imageUrl = row.imageUrl;
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return { ok: false, reason: "has-orders", message: HAS_ORDERS_MESSAGE };
    }
    console.error("deleteProduct: no se pudo eliminar el producto", error);
    return { ok: false, reason: "error", message: DELETE_ERROR_MESSAGE };
  }

  try {
    const [inUse] = await db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.imageUrl, imageUrl), ne(products.id, id)))
      .limit(1);
    if (!inUse) await deleteProductImage(imageUrl);
  } catch (error) {
    console.error("deleteProduct: no se pudo borrar la foto del producto", error);
  }

  revalidateCatalog(id);
  return { ok: true };
}
