import { z } from "zod";

/**
 * Producto del carrito tal como se guarda en `localStorage`. Ese valor lo puede editar cualquiera,
 * así que se valida igual que una entrada de usuario. `imageUrl` solo admite rutas locales
 * (`/images/...`): `next/image` falla con hosts no configurados.
 */
export const storedCartItemSchema = z
  .object({
    productId: z.string().min(1),
    title: z.string().min(1).max(200),
    priceCents: z.number().int().min(0),
    imageUrl: z.string().regex(/^\/(?!\/)/),
    stock: z.number().int().min(1),
    quantity: z.number().int().min(1),
  })
  .refine((item) => item.quantity <= item.stock, { path: ["quantity"] });

/** Contenido de la clave del carrito: un objeto con la lista, para poder sumar campos sin romper. */
export const storedCartSchema = z
  .object({
    items: z.array(storedCartItemSchema).max(200),
  })
  .refine((cart) => new Set(cart.items.map((item) => item.productId)).size === cart.items.length, {
    path: ["items"],
    message: "Hay productos repetidos.",
  });

export type StoredCart = z.infer<typeof storedCartSchema>;
