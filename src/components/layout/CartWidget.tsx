"use client";

import { FaCartShopping } from "react-icons/fa6";

export default function CartWidget() {
  // TODO(EH-22): conectar al carrito
  const unitCount = 0;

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
