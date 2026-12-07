"use client";

import { Button } from "@/components/ui";
import type { ProductView } from "@/lib/products";
import { useAddProduct } from "./useAddProduct";

/** Botón "Agregar" de la tarjeta: suma 1 unidad y abre el mini-carrito. Sin stock queda deshabilitado. */
export default function QuickAddButton({
  product,
  className,
}: {
  product: ProductView;
  className?: string;
}) {
  const addProduct = useAddProduct(product);
  const soldOut = product.stock <= 0;

  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      disabled={soldOut}
      aria-label={soldOut ? `${product.title}: sin stock` : `Agregar ${product.title} al carrito`}
      onClick={() => addProduct(1)}
    >
      {soldOut ? "Sin stock" : "Agregar"}
    </Button>
  );
}
