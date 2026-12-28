"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type AnimationEvent } from "react";
import { FaBagShopping, FaRegTrashCan } from "react-icons/fa6";
import { useReducedMotion } from "@/components/motion";
import QuantityStepper from "@/components/products/QuantityStepper";
import { Button, Card, Container, IconButton } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import styles from "./CartView.module.css";
import CartNotice from "./CartNotice";
import { useCart } from "./CartProvider";
import { useCartRevalidation } from "./useCartRevalidation";

/** Por si el navegador nunca avisa el fin de la animación (pestaña oculta, estilos desactivados). */
const EXIT_FALLBACK_MS = 600;

/**
 * Carrito: lista de productos con su contador y, al lado, el resumen con el total (fijo al
 * desplazarse desde 768 px). Los productos aparecen con una entrada suave y, al quitarlos, se
 * van con una salida antes de salir del carrito. Con `prefers-reduced-motion` se quitan al instante.
 */
export default function CartView() {
  const { items, hydrated, totalCents, totalUnits, removeItem, setQuantity, clearCart } = useCart();
  const checking = useCartRevalidation("cart");
  const reduceMotion = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Productos que ya están saliendo: se animan y recién al terminar se quitan del carrito.
  const [leaving, setLeaving] = useState<ReadonlySet<string>>(new Set());
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  // El botón que tenía el foco desaparece al quitar: el foco pasa al título (el del carrito o el del
  // estado vacío, por eso se hace después del render y no al quitar).
  const focusHeading = useRef(false);

  useEffect(() => {
    if (!focusHeading.current) return;
    focusHeading.current = false;
    headingRef.current?.focus();
  }, [items]);

  useEffect(() => {
    const timers = pending.current;
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  const finishRemoval = useCallback(
    (productId: string) => {
      const timer = pending.current.get(productId);
      // Ya se quitó (la animación terminó y además venció el plazo de respaldo): no repetir.
      if (timer === undefined) return;
      clearTimeout(timer);
      pending.current.delete(productId);
      setLeaving((current) => {
        const next = new Set(current);
        next.delete(productId);
        return next;
      });
      removeItem(productId);
      focusHeading.current = true;
    },
    [removeItem],
  );

  function startRemoval(productId: string) {
    if (reduceMotion) {
      removeItem(productId);
      focusHeading.current = true;
      return;
    }
    if (pending.current.has(productId)) return;
    pending.current.set(
      productId,
      setTimeout(() => finishRemoval(productId), EXIT_FALLBACK_MS),
    );
    setLeaving((current) => new Set(current).add(productId));
  }

  function handleAnimationEnd(event: AnimationEvent<HTMLElement>, productId: string) {
    // `animationend` también llega de los hijos: solo importa el de la salida de la propia fila.
    if (event.target !== event.currentTarget || !leaving.has(productId)) return;
    finishRemoval(productId);
  }

  // Mientras se lee el carrito guardado no se muestra ni "vacío" ni los productos. Pero el `main`
  // tiene que estar (con `flex: 1`): sin él el footer queda pegado al header y salta al llegar el
  // contenido (CLS 0,4 medido en EH-56).
  if (!hydrated) return <main className={styles.page} aria-busy="true" />;

  if (items.length === 0) {
    return (
      <main className={styles.page}>
        <Container size="narrow">
          <CartNotice />
          <Card className={styles.empty} padding="lg" tone="tint">
            <FaBagShopping className={styles.emptyIcon} aria-hidden="true" />
            <h1 ref={headingRef} tabIndex={-1} className={styles.emptyTitle}>
              Tu carrito está vacío
            </h1>
            <p className={styles.emptyText}>
              Todavía no agregaste productos. Mirá el catálogo y elegí lo que necesites.
            </p>
            <Button href="/" size="lg">
              Ver productos
            </Button>
          </Card>
        </Container>
      </main>
    );
  }

  return (
    <main className={styles.page} aria-busy={checking || undefined}>
      <Container>
        <header className={styles.header}>
          <h1 ref={headingRef} tabIndex={-1} className={styles.title}>
            Carrito
          </h1>
          {checking && (
            <p className={styles.checking} role="status">
              Revisando tu carrito…
            </p>
          )}
          <p className={styles.count} data-checking={checking || undefined}>
            {totalUnits} {totalUnits === 1 ? "unidad" : "unidades"}
          </p>
        </header>

        <CartNotice />

        <div className={styles.layout} data-checking={checking || undefined}>
          <ul className={styles.list} aria-label="Productos del carrito">
            {items.map((item) => {
              const isLeaving = leaving.has(item.productId);
              return (
                <li
                  key={item.productId}
                  className={styles.row}
                  data-leaving={isLeaving ? "true" : undefined}
                  inert={isLeaving}
                  onAnimationEnd={(event) => handleAnimationEnd(event, item.productId)}
                >
                  <div className={styles.rowInner}>
                    <article className={styles.item}>
                      <Image
                        className={styles.image}
                        src={item.imageUrl}
                        alt={item.title}
                        width={96}
                        height={96}
                      />
                      <div className={styles.details}>
                        <h2 className={styles.name}>{item.title}</h2>
                        <p className={styles.unitPrice}>
                          Precio por unidad: {formatPrice(item.priceCents)}
                        </p>
                        {item.quantity >= item.stock && (
                          <p className={styles.limit}>Máximo disponible</p>
                        )}
                      </div>
                      <IconButton
                        className={styles.remove}
                        label={`Eliminar ${item.title}`}
                        onClick={() => startRemoval(item.productId)}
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
                          <span>{formatPrice(item.priceCents * item.quantity)}</span>
                        </p>
                      </div>
                    </article>
                  </div>
                </li>
              );
            })}
          </ul>

          <Card as="aside" className={styles.summary} padding="md" aria-label="Resumen del carrito">
            <h2 className={styles.summaryTitle}>Resumen</h2>
            <p className={styles.summaryLine}>
              <span>
                {totalUnits} {totalUnits === 1 ? "unidad" : "unidades"}
              </span>
              <span>{formatPrice(totalCents)}</span>
            </p>
            <p className={styles.total}>
              <span>Total</span>
              <strong>{formatPrice(totalCents)}</strong>
            </p>
            <div className={styles.actions}>
              <Button href="/checkout" size="lg" fullWidth>
                Finalizar compra
              </Button>
              <Button href="/" variant="secondary" fullWidth>
                Seguir comprando
              </Button>
              <Button variant="ghost" fullWidth onClick={clearCart}>
                Vaciar carrito
              </Button>
            </div>
          </Card>
        </div>
      </Container>
    </main>
  );
}
