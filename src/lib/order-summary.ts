import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import type { OrderSummary } from "@/lib/orders";
import { isOrderId } from "@/lib/validation/order-id";

/**
 * Devuelve el resumen de la orden, o `null` si no existe. El id llega de la URL: si no es un UUID
 * se descarta sin consultar la base.
 */
export async function getOrderSummary(orderId: string): Promise<OrderSummary | null> {
  if (!isOrderId(orderId)) return null;

  const [order] = await db
    .select({
      id: orders.id,
      firstName: orders.firstName,
      lastName: orders.lastName,
      totalCents: orders.totalCents,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);
  if (!order) return null;

  const items = await db
    .select({
      title: orderItems.titleSnapshot,
      unitPriceCents: orderItems.unitPriceCents,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.id));

  return {
    id: order.id,
    customerName: [order.firstName, order.lastName].filter(Boolean).join(" "),
    items: items.map(({ title, unitPriceCents, quantity }) => ({
      title,
      quantity,
      subtotalCents: unitPriceCents * quantity,
    })),
    totalCents: order.totalCents,
  };
}
