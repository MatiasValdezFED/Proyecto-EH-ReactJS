"use client";

import { useState } from "react";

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
      <div className="counterButton">
        <button
          type="button"
          className="plusLess"
          aria-label="Quitar una unidad"
          disabled={outOfStock || quantity <= 1}
          onClick={() => setQuantity((current) => Math.max(1, current - 1))}
        >
          −
        </button>
        <span className="count" aria-live="polite">
          {outOfStock ? 0 : quantity}
        </span>
        <button
          type="button"
          className="plusLess"
          aria-label="Agregar una unidad"
          disabled={outOfStock || quantity >= stock}
          onClick={() => setQuantity((current) => Math.min(stock, current + 1))}
        >
          +
        </button>
      </div>
      <div className="addButton">
        <button type="button" disabled={outOfStock} onClick={() => onAdd(quantity)}>
          Agregar al carrito
        </button>
      </div>
    </>
  );
}
