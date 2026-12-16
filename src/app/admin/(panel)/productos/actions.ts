"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { products } from "@/db/schema";
import { ADMIN_PRODUCTS_PATH } from "@/lib/admin-paths";
import { requireAdmin } from "@/lib/session";
import { PRODUCT_STOCK_MAX, stockAdjustSchema } from "@/lib/validation/product";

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
