"use server";

import type { CartAvailability, CartAvailabilityResult } from "@/lib/cart-availability";
import { getPublishedProductsByIds } from "@/lib/products";
import { summarizeError } from "@/lib/safe-log";
import { cartAvailabilitySchema } from "@/lib/validation/cart";

/**
 * Estado actual (publicado, precio, stock) de los productos de un carrito. Es de solo lectura y
 * pública: un producto oculto responde igual que uno inexistente. No reemplaza a `createOrder`,
 * que vuelve a comprobar todo al comprar.
 */
export async function getCartAvailability(input: unknown): Promise<CartAvailabilityResult> {
  const parsed = cartAvailabilitySchema.safeParse(input);
  if (!parsed.success) return { ok: false };

  const ids = [...new Set(parsed.data.map((item) => item.productId))];
  try {
    const found = new Map(
      (await getPublishedProductsByIds(ids)).map((product) => [product.id, product]),
    );
    const availability: CartAvailability = Object.fromEntries(
      ids.map((id) => {
        const product = found.get(id);
        if (!product) return [id, { status: "unavailable" }];
        const { title, priceCents, stock, imageUrl } = product;
        return [id, { status: "available", title, priceCents, stock, imageUrl }];
      }),
    );
    return { ok: true, products: availability };
  } catch (error) {
    console.error("getCartAvailability: error inesperado", summarizeError(error));
    return { ok: false };
  }
}
