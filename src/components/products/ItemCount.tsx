"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import styles from "./ItemCount.module.css";
import QuantityStepper from "./QuantityStepper";

type ItemCountProps = {
  stock: number;
  onAdd: (quantity: number) => void;
  /** Avisa cada vez que cambia la cantidad elegida (para que otros controles la usen). */
  onQuantityChange?: (quantity: number) => void;
  /** `true` unos instantes después de agregar: el botón confirma con un texto y una animación breve. */
  added?: boolean;
  /** Muestra "Sin stock" arriba del contador. El detalle lo apaga porque ya lo dice el indicador. */
  showSoldOutNotice?: boolean;
};

/** Contador de unidades (mínimo 1, máximo el stock) con el botón "Agregar al carrito". */
export default function ItemCount({
  stock,
  onAdd,
  onQuantityChange,
  added = false,
  showSoldOutNotice = true,
}: ItemCountProps) {
  const [quantity, setQuantity] = useState(1);
  const outOfStock = stock < 1;

  const change = (next: number) => {
    setQuantity(next);
    onQuantityChange?.(next);
  };

  return (
    <div className={styles.item}>
      {outOfStock && showSoldOutNotice && <p className={styles.soldOut}>Sin stock</p>}
      <div className={styles.stepper}>
        <QuantityStepper
          value={outOfStock ? 0 : quantity}
          max={stock}
          onChange={change}
          decreaseLabel="Quitar una unidad"
          increaseLabel="Agregar una unidad"
          disabled={outOfStock}
        />
      </div>
      <Button
        size="lg"
        className={styles.add}
        disabled={outOfStock}
        data-added={added ? "true" : undefined}
        onClick={() => onAdd(quantity)}
      >
        {added ? "¡Agregado!" : "Agregar al carrito"}
      </Button>
      {/* Anuncia la confirmación a los lectores de pantalla (el botón cambia de texto). */}
      <span role="status" className="visually-hidden">
        {added ? "Producto agregado al carrito" : ""}
      </span>
    </div>
  );
}
