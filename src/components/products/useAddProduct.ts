"use client";

import { useCart } from "@/components/cart/CartProvider";
import type { ProductView } from "@/lib/products";
import { showToast } from "@/lib/toast";

/**
 * Devuelve la función que agrega unidades de un producto al carrito y abre el mini-carrito lateral.
 * La usan `AddToCart` (detalle) y `QuickAddButton` (tarjeta del catálogo). Si se pide más de lo que
 * permite el stock avisa con un toast.
 */
export function useAddProduct(product: ProductView) {
  const { addItem, openDrawer } = useCart();

  return function addProduct(quantity: number) {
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
  };
}
