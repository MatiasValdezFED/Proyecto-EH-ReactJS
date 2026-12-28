"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "./CartProvider";

/**
 * Revalida el carrito una vez por cada `visit` (la pantalla que se abrió; `null` si no hay ninguna
 * abierta). Devuelve `true` mientras espera la respuesta: en ese lapso no hay que mostrar precios
 * ni cantidades, que pueden ser viejos.
 */
export function useCartRevalidation(visit: string | null): boolean {
  const { items, hydrated, revalidateCart } = useCart();
  const started = useRef<string | null>(null);
  const [settled, setSettled] = useState<string | null>(null);

  useEffect(() => {
    if (visit === null || !hydrated || started.current === visit) return;
    started.current = visit;
    void revalidateCart(items).then(() => setSettled(visit));
  }, [visit, hydrated, items, revalidateCart]);

  return visit !== null && hydrated && items.length > 0 && settled !== visit;
}
