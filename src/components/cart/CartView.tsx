"use client";

import Image from "next/image";
import Link from "next/link";
import { FaRegTrashCan } from "react-icons/fa6";
import QuantityStepper from "@/components/products/QuantityStepper";
import { formatPrice } from "@/lib/format";
import { useCart } from "./CartProvider";

export default function CartView() {
  const { items, hydrated, totalCents, removeItem, setQuantity, clearCart } = useCart();

  // Mientras se lee el carrito guardado no se muestra ni "vacío" ni los productos.
  if (!hydrated) return null;

  if (items.length === 0) {
    return (
      <div className="cartActions">
        <h1>No hay productos en el carrito</h1>
        <Link className="carritoFinalizar" href="/">
          Ver productos
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="tituloCarrito">Carrito</h1>

      <ul className="articulosCarrito">
        {items.map((item) => (
          <li key={item.productId} className="articuloCarrito">
            <Image
              className="carritoImagen"
              src={item.imageUrl}
              alt={item.title}
              width={75}
              height={75}
            />
            <h3 className="artTitulo">{item.title}</h3>
            <QuantityStepper
              value={item.quantity}
              max={item.stock}
              onChange={(quantity) => setQuantity(item.productId, quantity)}
              decreaseLabel={`Restar una unidad de ${item.title}`}
              increaseLabel={`Sumar una unidad de ${item.title}`}
            />
            <p>Precio por unidad: {formatPrice(item.priceCents)}</p>
            <p>Subtotal: {formatPrice(item.priceCents * item.quantity)}</p>
            <button
              type="button"
              aria-label={`Eliminar ${item.title}`}
              onClick={() => removeItem(item.productId)}
            >
              <FaRegTrashCan size={23} color="white" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <div className="cartActions">
        <h2>Precio Total: {formatPrice(totalCents)}</h2>
        <button type="button" className="carritoFinalizar" onClick={clearCart}>
          Vaciar carrito
        </button>
        <Link className="carritoFinalizar" href="/checkout">
          Finalizar compra
        </Link>
      </div>
    </div>
  );
}
