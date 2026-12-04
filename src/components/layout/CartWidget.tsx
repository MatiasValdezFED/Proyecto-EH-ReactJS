"use client";

import { FaCartShopping } from "react-icons/fa6";
import { useCart } from "@/components/cart/CartProvider";

export default function CartWidget() {
  const { totalUnits: unitCount, hydrated } = useCart();

  return (
    <div className="cart">
      <span className="carritoLogo">
        <FaCartShopping size={28} aria-hidden="true" />
      </span>
      {/* Hasta hidratar no se muestra el número: evita el parpadeo 0 → N. */}
      {hydrated && (
        <span className="contadorCarrito" aria-label="Unidades en el carrito">
          {unitCount}
        </span>
      )}
    </div>
  );
}
