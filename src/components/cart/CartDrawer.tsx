"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FaRegTrashCan } from "react-icons/fa6";
import QuantityStepper from "@/components/products/QuantityStepper";
import { Button, Drawer, IconButton } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import styles from "./CartDrawer.module.css";
import CartNotice from "./CartNotice";
import { useCart } from "./CartProvider";
import { useCartRevalidation } from "./useCartRevalidation";

/** `id` del panel: lo referencia `aria-controls` del botón del carrito en el encabezado. */
export const CART_DRAWER_ID = "mini-carrito";

/**
 * Mini-carrito lateral: resumen del carrito para seguir comprando sin cambiar de página. Se abre al
 * agregar un producto y al tocar el ícono del carrito (el estado `open` vive en `CartProvider`).
 * El modal, el foco atrapado, Esc, el fondo y el bloqueo de scroll los resuelve `Drawer`.
 */
export default function CartDrawer() {
  const { items, hydrated, totalCents, removeItem, setQuantity, drawerOpen, closeDrawer } =
    useCart();
  const pathname = usePathname();

  // Se cierra al navegar (por ejemplo con "atrás" del navegador).
  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  // El panel está en todas las páginas, apenas fuera de pantalla. Lo que contiene (títulos, que
  // harían descargar la fuente de los encabezados, imágenes y enlaces, que Next prefetchearía en
  // cada carga) se dibuja recién la primera vez que se abre, y después se conserva para que la
  // animación de salida no muestre un panel vacío. Ver "Header y navegación" en el sistema de diseño.
  const [wasOpened, setWasOpened] = useState(false);
  if (drawerOpen && !wasOpened) setWasOpened(true);

  // Cada vez que se abre en una página distinta se comprueba que lo que muestra siga vigente.
  const checking = useCartRevalidation(drawerOpen ? pathname : null);

  const ready = wasOpened && hydrated;
  const hasItems = ready && items.length > 0;

  return (
    <Drawer
      id={CART_DRAWER_ID}
      open={drawerOpen}
      onClose={closeDrawer}
      title="Tu carrito"
      footer={
        hasItems ? (
          <>
            <p className={styles.total} data-checking={checking || undefined}>
              <span>Total</span>
              <strong>{formatPrice(totalCents)}</strong>
            </p>
            <div className={styles.actions}>
              <Button href="/checkout" fullWidth onClick={closeDrawer}>
                Finalizar compra
              </Button>
              <Button
                href="/cart"
                variant="secondary"
                fullWidth

                onClick={closeDrawer}
              >
                Ver carrito
              </Button>
            </div>
          </>
        ) : null
      }
    >
      {checking && (
        <p className={styles.checking} role="status">
          Revisando tu carrito…
        </p>
      )}
      {ready && <CartNotice />}
      {hasItems ? (
        <ul className={styles.list} data-checking={checking || undefined}>
          {items.map((item) => (
            <li key={item.productId} className={styles.item}>
              <Image
                className={styles.image}
                src={item.imageUrl}
                alt={item.title}
                width={64}
                height={64}
              />
              <div className={styles.details}>
                <h3 className={styles.name}>{item.title}</h3>
                <p className={styles.unitPrice}>{formatPrice(item.priceCents)} c/u</p>
                {item.quantity >= item.stock && <p className={styles.limit}>Máximo disponible</p>}
              </div>
              <IconButton
                className={styles.remove}
                label={`Eliminar ${item.title}`}
                onClick={() => removeItem(item.productId)}
              >
                <FaRegTrashCan />
              </IconButton>
              <div className={styles.line}>
                <div className={styles.stepper}>
                  <QuantityStepper
                    value={item.quantity}
                    max={item.stock}
                    onChange={(quantity) => setQuantity(item.productId, quantity)}
                    decreaseLabel={`Restar una unidad de ${item.title}`}
                    increaseLabel={`Sumar una unidad de ${item.title}`}
                  />
                </div>
                <p className={styles.subtotal}>
                  <span className={styles.subtotalLabel}>Subtotal</span>
                  {formatPrice(item.priceCents * item.quantity)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : ready ? (
        <div className={styles.empty}>
          <p>Tu carrito está vacío.</p>
          <Button href="/" variant="secondary" onClick={closeDrawer}>
            Ver productos
          </Button>
        </div>
      ) : null}
    </Drawer>
  );
}
