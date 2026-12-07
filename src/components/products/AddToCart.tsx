"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import type { ProductView } from "@/lib/products";
import styles from "./AddToCart.module.css";
import ItemCount from "./ItemCount";
import { useAddProduct } from "./useAddProduct";

/** Cuánto dura la confirmación "¡Agregado!" en el botón. */
export const ADDED_FEEDBACK_MS = 1800;

/**
 * Compra del detalle: contador y botón para agregar al carrito. Al agregar se abre el mini-carrito
 * lateral (con "Ver carrito" y "Finalizar compra"); el botón queda en pantalla para que el foco
 * vuelva a él al cerrar el panel, y confirma un instante con "¡Agregado!". En mobile se suma una
 * barra fija abajo con el precio y "Agregar" (usa la cantidad elegida). Solo el aviso de stock sigue
 * siendo un toast.
 */
export default function AddToCart({ product }: { product: ProductView }) {
  const addProduct = useAddProduct(product);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const soldOut = product.stock < 1;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function handleAdd(units: number) {
    addProduct(units);
    setAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), ADDED_FEEDBACK_MS);
  }

  return (
    <>
      <ItemCount
        stock={product.stock}
        onAdd={handleAdd}
        onQuantityChange={setQuantity}
        added={added}
        showSoldOutNotice={false}
      />
      {/* Solo en mobile (el CSS la oculta desde 768 px). `data-purchase-bar` deja a globals.css subir
          el botón de WhatsApp y darle aire al footer para que la barra no los tape. */}
      <div className={styles.bar} data-purchase-bar>
        <span className={styles.price}>{formatPrice(product.priceCents)}</span>
        <Button
          disabled={soldOut}
          data-added={added ? "true" : undefined}
          className={styles.barButton}
          aria-label={
            soldOut
              ? `${product.title}: sin stock`
              : `Agregar ${quantity} ${quantity === 1 ? "unidad" : "unidades"} de ${product.title} al carrito`
          }
          onClick={() => handleAdd(quantity)}
        >
          {soldOut
            ? "Sin stock"
            : added
              ? "¡Agregado!"
              : quantity > 1
                ? `Agregar (${quantity})`
                : "Agregar"}
        </Button>
      </div>
    </>
  );
}
