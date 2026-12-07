"use client";

import type { ProductView } from "@/lib/products";
import ItemCount from "./ItemCount";
import { useAddProduct } from "./useAddProduct";

/**
 * Contador y botón para agregar un producto al carrito. Al agregar se abre el mini-carrito lateral
 * (con "Ver carrito" y "Finalizar compra"); el botón queda en pantalla para que el foco vuelva a él
 * al cerrar el panel. Solo el aviso de stock sigue siendo un toast.
 */
export default function AddToCart({ product }: { product: ProductView }) {
  const addProduct = useAddProduct(product);

  return <ItemCount stock={product.stock} onAdd={addProduct} />;
}
