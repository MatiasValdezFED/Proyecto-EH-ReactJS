"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import { showToast } from "@/lib/toast";
import {
  cartReducer,
  initialCartState,
  selectQuantity,
  selectTotalCents,
  selectTotalUnits,
  type CartItem,
} from "./cartReducer";
import { CART_STORAGE_KEY, parseStoredCart, readStoredCart, writeStoredCart } from "./cartStorage";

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
  /** `false` hasta que se leyó el carrito guardado: antes de eso el carrito aparece vacío. */
  hydrated: boolean;
  totalUnits: number;
  totalCents: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity: number) => AddItemResult;
  removeItem: (productId: string) => void;
  /** Fija la cantidad de un producto del carrito (limitada al stock; 0 lo elimina). */
  setQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  /** Vacía el carrito sin avisar: para después de una compra, donde el aviso sería confuso. */
  resetCart: () => void;
  /** Si el mini-carrito lateral (`CartDrawer`) está abierto. */
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export default function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, initialCartState);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // Se lee `localStorage` en un efecto, nunca durante el render, para no romper la hidratación.
  useEffect(() => {
    dispatch({ type: "HYDRATE", items: readStoredCart() });
  }, []);

  // Se guarda recién después de hidratar: si no, el carrito vacío inicial pisaría el guardado.
  useEffect(() => {
    if (state.hydrated) writeStoredCart(state.items);
  }, [state.hydrated, state.items]);

  // Sincroniza entre pestañas: `storage` solo se dispara en las otras pestañas, no en la que escribe.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.storageArea !== window.localStorage) return;
      // `key === null` es `localStorage.clear()`.
      if (event.key !== null && event.key !== CART_STORAGE_KEY) return;
      dispatch({
        type: "HYDRATE",
        items: parseStoredCart(event.key === null ? null : event.newValue),
      });
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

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

  const setQuantity = useCallback((productId: string, quantity: number) => {
    dispatch({ type: "SET_QUANTITY", productId, quantity });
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
      hydrated: state.hydrated,
      totalUnits: selectTotalUnits(state),
      totalCents: selectTotalCents(state),
      addItem,
      removeItem,
      setQuantity,
      clearCart,
      resetCart,
      drawerOpen,
      openDrawer,
      closeDrawer,
    }),
    [
      state,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
      resetCart,
      drawerOpen,
      openDrawer,
      closeDrawer,
    ],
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
