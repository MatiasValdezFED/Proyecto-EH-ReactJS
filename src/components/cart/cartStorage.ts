import { storedCartSchema } from "@/lib/validation/cart";
import type { CartItem } from "./cartReducer";

/** El sufijo de versión permite cambiar el formato en el futuro sin leer datos viejos por error. */
export const CART_STORAGE_KEY = "entre-hilos:cart:v1";

/**
 * Convierte lo guardado en un carrito. Si no hay nada, no es JSON o no cumple el esquema, devuelve
 * un carrito vacío: un valor corrupto nunca debe romper la app.
 */
export function parseStoredCart(raw: string | null): CartItem[] {
  if (raw === null) return [];
  try {
    const parsed = storedCartSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.items : [];
  } catch {
    return [];
  }
}

/** Lee el carrito guardado. Solo se llama desde un efecto: en el servidor no existe `localStorage`. */
export function readStoredCart(): CartItem[] {
  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    // `localStorage` puede lanzar (modo privado estricto, almacenamiento bloqueado).
    return [];
  }
}

/** Guarda el carrito; si está vacío borra la clave. Un error de almacenamiento no debe romper la compra. */
export function writeStoredCart(items: CartItem[]): void {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items }));
    }
  } catch {
    // Sin almacenamiento disponible el carrito sigue funcionando en memoria.
  }
}
