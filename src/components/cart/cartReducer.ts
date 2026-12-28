import type { CartAvailability } from "@/lib/cart-availability";
import { reconcileCart, type CartChange } from "./reconcileCart";

/** Producto dentro del carrito. Los precios van en centavos, igual que en la base de datos. */
export type CartItem = {
  productId: string;
  title: string;
  priceCents: number;
  imageUrl: string;
  stock: number;
  quantity: number;
};

export type CartState = {
  items: CartItem[];
  /** `true` cuando ya se leyó el carrito guardado. Antes no hay que mostrar ni guardar nada. */
  hydrated: boolean;
  /** Cambios detectados al revalidar que todavía no se descartaron. */
  changes: CartChange[];
};

export type CartAction =
  | { type: "ADD"; item: Omit<CartItem, "quantity">; quantity: number }
  | { type: "REMOVE"; productId: string }
  | { type: "SET_QUANTITY"; productId: string; quantity: number }
  | { type: "CLEAR" }
  /** Corrige el carrito con el estado actual de los productos (EH-79). */
  | { type: "RECONCILE"; availability: CartAvailability }
  | { type: "DISMISS_CHANGES" }
  /** Reemplaza el carrito por el guardado (al montar o cuando cambia en otra pestaña). */
  | { type: "HYDRATE"; items: CartItem[] };

export const initialCartState: CartState = { items: [], hydrated: false, changes: [] };

/**
 * Reducer puro del carrito.
 *
 * `ADD` suma la cantidad a un producto que ya está en el carrito sin superar el stock. Si hay que
 * recortar no falla: quien llama compara `selectQuantity` antes y después para decidir el mensaje.
 *
 * `SET_QUANTITY` fija la cantidad exacta de un producto que ya está en el carrito: la limita al
 * stock y, si es 0 o menos, lo elimina. Una cantidad que no es un entero o un producto que no está
 * no cambian nada.
 */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD": {
      const { item, quantity } = action;
      if (!Number.isInteger(quantity) || quantity < 1 || item.stock < 1) {
        return state;
      }

      const existing = state.items.find((cartItem) => cartItem.productId === item.productId);
      // Un aviso viejo sobre este producto deja de tener sentido al volver a agregarlo.
      const changes = state.changes.filter((change) => change.productId !== item.productId);
      // Se usan los datos del producto que llegan ahora (stock y precio pueden haber cambiado).
      const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, item.stock);

      if (!existing) {
        return { ...state, changes, items: [...state.items, { ...item, quantity: nextQuantity }] };
      }
      return {
        ...state,
        changes,
        items: state.items.map((cartItem) =>
          cartItem.productId === item.productId ? { ...item, quantity: nextQuantity } : cartItem,
        ),
      };
    }
    case "REMOVE":
      return {
        ...state,
        items: state.items.filter((item) => item.productId !== action.productId),
      };
    case "SET_QUANTITY": {
      const { productId, quantity } = action;
      const existing = state.items.find((item) => item.productId === productId);
      if (!existing || !Number.isInteger(quantity)) {
        return state;
      }
      if (quantity <= 0) {
        return { ...state, items: state.items.filter((item) => item.productId !== productId) };
      }
      const nextQuantity = Math.min(quantity, existing.stock);
      if (nextQuantity === existing.quantity) {
        return state;
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.productId === productId ? { ...item, quantity: nextQuantity } : item,
        ),
      };
    }
    case "CLEAR":
      return { ...state, items: [], changes: [] };
    case "RECONCILE": {
      const { items, changes } = reconcileCart(state.items, action.availability);
      if (items === state.items) return state;
      // De un mismo producto y tipo queda solo el aviso más nuevo.
      const kept = state.changes.filter(
        (old) =>
          !changes.some((next) => next.productId === old.productId && next.type === old.type),
      );
      return { ...state, items, changes: [...kept, ...changes] };
    }
    case "DISMISS_CHANGES":
      return { ...state, changes: [] };
    case "HYDRATE":
      return { ...state, items: action.items, hydrated: true };
  }
}

/** Unidades totales del carrito (suma de las cantidades, no de líneas). */
export function selectTotalUnits(state: CartState): number {
  return state.items.reduce((total, item) => total + item.quantity, 0);
}

/** Total del carrito en centavos. */
export function selectTotalCents(state: CartState): number {
  return state.items.reduce((total, item) => total + item.priceCents * item.quantity, 0);
}

/** Cantidad de un producto en el carrito (0 si no está). */
export function selectQuantity(state: CartState, productId: string): number {
  return state.items.find((item) => item.productId === productId)?.quantity ?? 0;
}
