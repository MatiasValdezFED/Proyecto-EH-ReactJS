"use server";

import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { dbPool } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { buildOrder } from "@/lib/orders";
import { summarizeError } from "@/lib/safe-log";
import { orderInputSchema } from "@/lib/validation/order";

export type CreateOrderResult =
  | { ok: true; orderId: string }
  | {
      ok: false;
      message: string;
      fieldErrors?: Record<string, string[]>;
      /** Producto que ya no se vende: el cliente lo nombra con los datos de su carrito. */
      unavailableProductId?: string;
    };

/** Error con un texto apto para mostrar al usuario; al lanzarlo dentro de la transacción la revierte. */
class OrderRejectedError extends Error {
  constructor(
    message: string,
    readonly unavailableProductId?: string,
  ) {
    super(message);
  }
}

const GENERIC_ERROR_MESSAGE = "No pudimos procesar tu pedido. Intentá de nuevo en unos minutos.";

/**
 * Crea una orden: valida los datos, lee los productos con bloqueo de fila, calcula el total con los
 * precios de la base (nunca los del cliente), inserta la orden y descuenta el stock, todo en una
 * única transacción. Si algo falla no queda nada escrito.
 */
export async function createOrder(input: unknown): Promise<CreateOrderResult> {
  const parsed = orderInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revisá los datos del formulario.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const order = parsed.data;

  try {
    const orderId = await dbPool.transaction(async (tx) => {
      const productIds = [...new Set(order.items.map((item) => item.productId))];

      // Se bloquean las filas en un orden fijo (por id) para evitar deadlocks entre pedidos.
      // Un producto oculto no se devuelve: para `buildOrder` es como uno inexistente, y el cliente
      // recibe el mismo aviso ("ya no está disponible").
      const rows = await tx
        .select({
          id: products.id,
          title: products.title,
          priceCents: products.priceCents,
          stock: products.stock,
        })
        .from(products)
        .where(and(inArray(products.id, productIds), eq(products.published, true)))
        .orderBy(asc(products.id))
        .for("update");

      const built = buildOrder(rows, order.items);
      if (!built.ok) {
        console.error("createOrder: orden rechazada", built);
        throw new OrderRejectedError(
          built.code === "OUT_OF_STOCK"
            ? `No hay stock suficiente de "${built.title}". Quedan ${built.available} unidades.`
            : "Uno de los productos de tu carrito ya no está disponible.",
          built.code === "PRODUCT_NOT_FOUND" ? built.productId : undefined,
        );
      }

      const [created] = await tx
        .insert(orders)
        .values({
          firstName: order.firstName || null,
          lastName: order.lastName || null,
          phone: order.phone,
          email: order.email,
          totalCents: built.totalCents,
        })
        .returning({ id: orders.id });

      await tx.insert(orderItems).values(
        built.lines.map((line) => ({
          orderId: created.id,
          productId: line.productId,
          titleSnapshot: line.title,
          unitPriceCents: line.unitPriceCents,
          quantity: line.quantity,
        })),
      );

      for (const line of built.lines) {
        const updated = await tx
          .update(products)
          .set({ stock: sql`${products.stock} - ${line.quantity}` })
          .where(and(eq(products.id, line.productId), gte(products.stock, line.quantity)))
          .returning({ id: products.id });
        if (updated.length !== 1) {
          throw new OrderRejectedError(
            `No hay stock suficiente de "${line.title}". Probá con una cantidad menor.`,
          );
        }
      }

      return created.id;
    });

    return { ok: true, orderId };
  } catch (error) {
    if (error instanceof OrderRejectedError) {
      return {
        ok: false,
        message: error.message,
        unavailableProductId: error.unavailableProductId,
      };
    }
    // Solo datos técnicos: el error de Drizzle trae los valores de la consulta (nombre, teléfono y
    // email del cliente) y no debe llegar a los logs.
    console.error("createOrder: error inesperado", summarizeError(error));
    return { ok: false, message: GENERIC_ERROR_MESSAGE };
  }
}
