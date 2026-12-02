"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { showToast } from "@/lib/toast";
import type { ProductView } from "@/lib/products";
import ItemCount from "./ItemCount";

/** Contador y botón para agregar un producto al carrito; después ofrece ir al carrito o seguir comprando. */
export default function AddToCart({ product }: { product: ProductView }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleAdd(quantity: number) {
    const result = addItem(
      {
        productId: product.id,
        title: product.title,
        priceCents: product.priceCents,
        imageUrl: product.imageUrl,
        stock: product.stock,
      },
      quantity,
    );

    if (result.clamped) {
      showToast(
        `Solo hay ${product.stock} unidades disponibles; tu carrito ya tiene el máximo`,
        "linear-gradient(to right, #72002e, #70566d)",
      );
    } else {
      showToast("Producto añadido", "linear-gradient(to right, #72002e, #70566d)");
    }
    setAdded(true);
  }

  if (added) {
    return (
      <div>
        <Link href="/cart" className="btn btn-primary btnFinalizar">
          Ir al carrito
        </Link>
        <Link href="/" className="btn btn-primary btnFinalizar">
          Seguir comprando
        </Link>
      </div>
    );
  }

  return <ItemCount stock={product.stock} onAdd={handleAdd} />;
}
