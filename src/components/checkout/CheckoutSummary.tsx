"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { FaChevronDown } from "react-icons/fa6";
import type { CartItem } from "@/components/cart/cartReducer";
import { Card } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import styles from "./CheckoutSummary.module.css";

/**
 * Resumen de la compra. En mobile va arriba del formulario y se pliega: cerrado muestra solo el total
 * y el botón "Ver detalle". Desde 768 px queda siempre abierto y fijo al desplazarse (el botón se
 * oculta con CSS). El detalle plegado no se muestra ni se lee: `visibility: hidden` lo saca del
 * árbol de accesibilidad.
 */
export default function CheckoutSummary({
  items,
  totalCents,
}: {
  items: CartItem[];
  totalCents: number;
}) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  return (
    <Card as="section" className={styles.summary} padding="md" aria-label="Resumen de tu compra">
      <div className={styles.header}>
        <h2 className={styles.title}>Resumen de tu compra</h2>
        <button
          type="button"
          className={`ui-button ${styles.toggle}`}
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? "Ocultar detalle" : "Ver detalle"}
          <FaChevronDown className={styles.chevron} aria-hidden="true" />
        </button>
      </div>

      <div id={bodyId} className={styles.body} data-open={open ? "true" : "false"}>
        <div className={styles.bodyInner}>
          <ul className={styles.list}>
            {items.map((item) => (
              <li key={item.productId} className={styles.item}>
                <Image
                  className={styles.image}
                  src={item.imageUrl}
                  alt={item.title}
                  width={56}
                  height={56}
                />
                <div className={styles.details}>
                  <h3 className={styles.name}>{item.title}</h3>
                  <p className={styles.quantity}>Cantidad: {item.quantity}</p>
                </div>
                <p className={styles.subtotal}>{formatPrice(item.priceCents * item.quantity)}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className={styles.total}>
        <span>Total</span>
        <strong>{formatPrice(totalCents)}</strong>
      </p>
      <Link href="/cart" className={styles.edit}>
        Editar carrito
      </Link>
    </Card>
  );
}
