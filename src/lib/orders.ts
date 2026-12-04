/** Producto tal como se lee de la base al armar una orden. */
export type OrderProduct = {
  id: string;
  title: string;
  priceCents: number;
  stock: number;
};

export type OrderLine = {
  productId: string;
  title: string;
  unitPriceCents: number;
  quantity: number;
};

export type BuildOrderResult =
  | { ok: true; lines: OrderLine[]; totalCents: number }
  | { ok: false; code: "PRODUCT_NOT_FOUND"; productId: string }
  | { ok: false; code: "OUT_OF_STOCK"; productId: string; title: string; available: number };

/**
 * Arma las líneas y el total de una orden a partir de los productos leídos de la base.
 *
 * Los precios y los títulos salen siempre de `products`, nunca del cliente: `items` solo aporta
 * qué producto y cuántas unidades. Si un mismo producto aparece varias veces se suman sus cantidades.
 */
export function buildOrder(
  products: readonly OrderProduct[],
  items: readonly { productId: string; quantity: number }[],
): BuildOrderResult {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity);
  }

  const productsById = new Map(products.map((product) => [product.id, product]));
  const lines: OrderLine[] = [];
  let totalCents = 0;

  for (const [productId, quantity] of quantities) {
    const product = productsById.get(productId);
    if (!product) {
      return { ok: false, code: "PRODUCT_NOT_FOUND", productId };
    }
    if (quantity > product.stock) {
      return {
        ok: false,
        code: "OUT_OF_STOCK",
        productId,
        title: product.title,
        available: product.stock,
      };
    }
    lines.push({ productId, title: product.title, unitPriceCents: product.priceCents, quantity });
    totalCents += product.priceCents * quantity;
  }

  return { ok: true, lines, totalCents };
}

/** Resumen de una orden ya creada, listo para mostrar y para armar el mensaje de WhatsApp. */
export type OrderSummary = {
  id: string;
  /** Nombre y apellido juntos; vacío si el cliente no los completó. */
  customerName: string;
  items: { title: string; quantity: number; subtotalCents: number }[];
  totalCents: number;
};

/** Número de orden que se muestra al cliente: los primeros 8 caracteres del id. */
export function orderNumber(orderId: string): string {
  return orderId.slice(0, 8);
}
