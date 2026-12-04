"use client";

import { useState } from "react";
import QuantityStepper from "./QuantityStepper";

type ItemCountProps = {
  stock: number;
  onAdd: (quantity: number) => void;
};

/** Contador de unidades (mínimo 1, máximo el stock) con el botón "Agregar al carrito". */
export default function ItemCount({ stock, onAdd }: ItemCountProps) {
  const [quantity, setQuantity] = useState(1);
  const outOfStock = stock < 1;

  return (
    <>
      {outOfStock && <p className="sinStock">Sin stock</p>}
      <QuantityStepper
        value={outOfStock ? 0 : quantity}
        max={stock}
        onChange={setQuantity}
        decreaseLabel="Quitar una unidad"
        increaseLabel="Agregar una unidad"
        disabled={outOfStock}
      />
      <div className="addButton">
        <button type="button" disabled={outOfStock} onClick={() => onAdd(quantity)}>
          Agregar al carrito
        </button>
      </div>
    </>
  );
}
