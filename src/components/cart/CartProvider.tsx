"use client";

import { createContext, useCallback, useContext, useMemo, useReducer } from "react";
import { showToast } from "@/lib/toast";
import {
  cartReducer,
  initialCartState,
  selectQuantity,
  selectTotalCents,
  selectTotalUnits,
  type CartItem,
} from "./cartReducer";

export type AddItemResult = {
  /** Unidades que realmente se sumaron (puede ser menos que las pedidas si se alcanzó el stock). */
  added: number;
  /** `true` si se pidieron más unidades de las que el stock permitía. */
  clamped: boolean;
  /** Unidades de ese producto que quedaron en el carrito. */
  quantityInCart: number;
};

type CartContextValue = {
  items: CartItem[];
  totalUnits: number;
  totalCents: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity: number) => AddItemResult;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  /** Vacía el carrito sin avisar: para después de una compra, donde el aviso sería confuso. */
  resetCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);

  const addItem = useCallback<CartContextValue["addItem"]>(
    (item, quantity) => {
      const action = { type: "ADD", item, quantity } as const;
      const before = selectQuantity(state, item.productId);
      const after = selectQuantity(cartReducer(state, action), item.productId);
      dispatch(action);
      return { added: after - before, clamped: after - before < quantity, quantityInCart: after };
    },
    [state],
  );

  const removeItem = useCallback((productId: string) => {
    dispatch({ type: "REMOVE", productId });
    showToast("Producto Borrado", "linear-gradient(to right, black, black)");
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR" });
    showToast("Carrito Vaciado", "linear-gradient(to right, red, red)");
  }, []);

  const resetCart = useCallback(() => {
    dispatch({ type: "CLEAR" });
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items: state.items,
      totalUnits: selectTotalUnits(state),
      totalCents: selectTotalCents(state),
      addItem,
      removeItem,
      clearCart,
      resetCart,
    }),
    [state, addItem, removeItem, clearCart, resetCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe usarse dentro de <CartProvider>.");
  }
  return context;
}
