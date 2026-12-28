import { z } from "zod";
import { MAX_CART_ITEMS } from "@/components/cart/cartStorage";

/** Lo que el cliente manda para revalidar el carrito: solo los ids. */
export const cartAvailabilitySchema = z
  .array(z.object({ productId: z.string().min(1).max(100) }))
  .max(MAX_CART_ITEMS);
