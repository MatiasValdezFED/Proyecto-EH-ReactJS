/** Estado actual de un producto del carrito. Solo lleva datos que la tienda ya muestra. */
export type ProductAvailability =
  | { status: "available"; title: string; priceCents: number; stock: number; imageUrl: string }
  | { status: "unavailable" };

/** Respuesta de la revalidación del carrito, indexada por id de producto. */
export type CartAvailability = Record<string, ProductAvailability>;

export type CartAvailabilityResult = { ok: true; products: CartAvailability } | { ok: false };
