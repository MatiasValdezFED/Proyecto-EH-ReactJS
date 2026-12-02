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
};

export type CartAction =
  | { type: "ADD"; item: Omit<CartItem, "quantity">; quantity: number }
  | { type: "REMOVE"; productId: string }
  | { type: "CLEAR" };

export const initialCartState: CartState = { items: [] };

/**
 * Reducer puro del carrito.
 *
 * `ADD` suma la cantidad a un producto que ya está en el carrito sin superar el stock. Si hay que
 * recortar no falla: quien llama compara `selectQuantity` antes y después para decidir el mensaje.
 */
export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD": {
      const { item, quantity } = action;
      if (!Number.isInteger(quantity) || quantity < 1 || item.stock < 1) {
        return state;
      }

      const existing = state.items.find((cartItem) => cartItem.productId === item.productId);
      // Se usan los datos del producto que llegan ahora (stock y precio pueden haber cambiado).
      const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, item.stock);

      if (!existing) {
        return { items: [...state.items, { ...item, quantity: nextQuantity }] };
      }
      return {
        items: state.items.map((cartItem) =>
          cartItem.productId === item.productId ? { ...item, quantity: nextQuantity } : cartItem,
        ),
      };
    }
    case "REMOVE":
      return { items: state.items.filter((item) => item.productId !== action.productId) };
    case "CLEAR":
      return initialCartState;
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
