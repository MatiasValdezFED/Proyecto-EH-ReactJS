"use client";

import { useState } from "react";
import { FaCartShopping } from "react-icons/fa6";
import { useCart } from "@/components/cart/CartProvider";
import styles from "./CartWidget.module.css";

/** Ícono del carrito con el total de unidades. El número hace un salto breve cuando cambia. */
export default function CartWidget() {
  const { totalUnits, hydrated } = useCart();

  // Último total mostrado. `animate` es falso en la primera lectura (al cargar la página no hay
  // nada que avisar) y verdadero en los cambios posteriores. Se ajusta durante el render, sin efecto.
  const [shown, setShown] = useState<{ count: number; animate: boolean } | null>(null);
  if (hydrated && (shown === null || shown.count !== totalUnits)) {
    setShown({ count: totalUnits, animate: shown !== null });
  }

  return (
    <span className={styles.cart}>
      <span className={styles.icon}>
        <FaCartShopping size={24} aria-hidden="true" />
      </span>
      {/* Hasta hidratar no se muestra el número: evita el parpadeo 0 → N. Con `key`, cada cambio
          vuelve a montar el número y reinicia la animación. */}
      {shown && (
        <span
          key={shown.count}
          className={styles.badge}
          data-animate={shown.animate}
          aria-label="Unidades en el carrito"
        >
          {shown.count}
        </span>
      )}
    </span>
  );
}
