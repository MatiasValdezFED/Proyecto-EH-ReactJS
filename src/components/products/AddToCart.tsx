"use client";

import { useCart } from "@/components/cart/CartProvider";
import { showToast } from "@/lib/toast";
import type { ProductView } from "@/lib/products";
import ItemCount from "./ItemCount";

/**
 * Contador y botón para agregar un producto al carrito. Al agregar se abre el mini-carrito lateral
 * (con "Ver carrito" y "Finalizar compra"); el botón queda en pantalla para que el foco vuelva a él
 * al cerrar el panel. Solo el aviso de stock sigue siendo un toast.
 */
export default function AddToCart({ product }: { product: ProductView }) {
  const { addItem, openDrawer } = useCart();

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
    }
    openDrawer();
  }

  return <ItemCount stock={product.stock} onAdd={handleAdd} />;
}
