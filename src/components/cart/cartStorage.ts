import type { CartItem } from "./cartReducer";

/** El sufijo de versión permite cambiar el formato en el futuro sin leer datos viejos por error. */
export const CART_STORAGE_KEY = "entre-hilos:cart:v1";

export const MAX_CART_ITEMS = 200;
const isNonNegativeInt = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;
const isPositiveInt = (value: unknown): value is number => isNonNegativeInt(value) && value >= 1;

/**
 * Imágenes que el carrito acepta: las locales (`/images/...`) y las que la administradora sube a
 * Vercel Blob, el único host externo habilitado en `next.config.ts` (`next/image` falla con otros).
 */
export function isCartImageUrl(value: string): boolean {
  if (/^\/(?!\/)/.test(value)) return true;
  return /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/products\//i.test(value);
}

/**
 * Valida un producto guardado y devuelve solo los campos conocidos, o `null`. Lo guardado en
 * `localStorage` lo puede editar cualquiera, así que se trata como una entrada de usuario.
 * Se valida a mano y no con Zod: Zod viajaba en el JavaScript de todas las páginas
 * (unos 30 KB gzip) solo para esto, y el servidor recalcula precios y stock al crear la orden.
 */
function parseStoredItem(value: unknown): CartItem | null {
  if (typeof value !== "object" || value === null) return null;
  const { productId, title, priceCents, imageUrl, stock, quantity } = value as Record<
    string,
    unknown
  >;
  if (typeof productId !== "string" || productId.length < 1) return null;
  if (typeof title !== "string" || title.length < 1 || title.length > 200) return null;
  if (!isNonNegativeInt(priceCents)) return null;
  if (typeof imageUrl !== "string" || !isCartImageUrl(imageUrl)) return null;
  if (!isPositiveInt(stock) || !isPositiveInt(quantity) || quantity > stock) return null;
  return { productId, title, priceCents, imageUrl, stock, quantity };
}

/**
 * Convierte lo guardado en un carrito. Si no hay nada, no es JSON o no cumple el formato (un
 * producto inválido o repetido invalida todo), devuelve un carrito vacío: un valor corrupto nunca
 * debe romper la app.
 */
export function parseStoredCart(raw: string | null): CartItem[] {
  if (raw === null) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const list = (parsed as { items?: unknown } | null)?.items;
    if (!Array.isArray(list) || list.length > MAX_CART_ITEMS) return [];
    const items = list.map(parseStoredItem);
    if (items.some((item) => item === null)) return [];
    const valid = items as CartItem[];
    return new Set(valid.map((item) => item.productId)).size === valid.length ? valid : [];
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
