import type { CartAvailability } from "@/lib/cart-availability";
import { formatPrice } from "@/lib/format";
import type { CartItem } from "./cartReducer";
import { isCartImageUrl } from "./cartStorage";

/** Algo que cambió en el carrito y hay que contarle a la persona. */
export type CartChange = { productId: string; title: string } & (
  | { type: "unavailable" }
  | { type: "out-of-stock" }
  | { type: "price"; priceCents: number }
  | { type: "quantity"; quantity: number }
);

/**
 * Corrige el carrito con el estado actual de los productos: quita los que ya no se venden o no
 * tienen stock, actualiza precio, título, imagen y stock, y recorta la cantidad. Un producto que no
 * figura en `availability` (se agregó mientras se consultaba) queda como está. Los productos sin
 * cambios conservan la misma referencia.
 */
export function reconcileCart(
  items: CartItem[],
  availability: CartAvailability,
): { items: CartItem[]; changes: CartChange[] } {
  const changes: CartChange[] = [];
  let modified = false;

  const next = items.flatMap((item) => {
    const current = availability[item.productId];
    if (!current) return [item];

    const { productId } = item;
    if (current.status === "unavailable" || current.stock < 1) {
      const type = current.status === "unavailable" ? "unavailable" : "out-of-stock";
      changes.push({ type, productId, title: item.title });
      modified = true;
      return [];
    }

    const { title, priceCents, stock } = current;
    // Misma regla que al leer el carrito guardado: una URL que no pasaría lo invalidaría entero.
    const imageUrl = isCartImageUrl(current.imageUrl) ? current.imageUrl : item.imageUrl;
    const quantity = Math.min(item.quantity, stock);

    if (priceCents !== item.priceCents) {
      changes.push({ type: "price", productId, title, priceCents });
    }
    if (quantity !== item.quantity) {
      changes.push({ type: "quantity", productId, title, quantity });
    }

    const updated = { productId, title, priceCents, imageUrl, stock, quantity };
    const same = (Object.keys(updated) as (keyof CartItem)[]).every(
      (key) => updated[key] === item[key],
    );
    if (same) return [item];
    modified = true;
    return [updated];
  });

  return { items: modified ? next : items, changes };
}

/** Texto del aviso, partido alrededor del nombre del producto para poder destacarlo. */
export function describeCartChange(change: CartChange): [before: string, after: string] {
  switch (change.type) {
    case "unavailable":
      return ["Quitamos ", " porque ya no está disponible."];
    case "out-of-stock":
      return ["Quitamos ", " porque se quedó sin stock."];
    case "price":
      return ["El precio de ", ` cambió a ${formatPrice(change.priceCents)}.`];
    case "quantity":
      return [`${change.quantity === 1 ? "Queda" : "Quedan"} solo ${change.quantity} de `, "."];
  }
}
