"use client";

import { FaCartShopping } from "react-icons/fa6";
import { useCart } from "@/components/cart/CartProvider";

export default function CartWidget() {
  const { totalUnits: unitCount } = useCart();

  return (
    <div className="cart">
      <span className="carritoLogo">
        <FaCartShopping size={28} aria-hidden="true" />
      </span>
      <span className="contadorCarrito" aria-label="Unidades en el carrito">
        {unitCount}
      </span>
    </div>
  );
}
