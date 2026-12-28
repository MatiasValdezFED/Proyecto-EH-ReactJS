"use client";

import { Button } from "@/components/ui";
import styles from "./CartNotice.module.css";
import { useCart } from "./CartProvider";
import { describeCartChange } from "./reconcileCart";

/**
 * Lo que cambió en el carrito desde que se armó. La región `status` está siempre en la página para
 * que los lectores de pantalla anuncien el aviso cuando aparece.
 */
export default function CartNotice({ className }: { className?: string }) {
  const { changes, dismissChanges } = useCart();

  return (
    <div role="status" className={className}>
      {changes.length > 0 && (
        <div className={styles.notice}>
          <ul className={styles.list}>
            {changes.map((change) => {
              const [before, after] = describeCartChange(change);
              return (
                <li key={`${change.type}:${change.productId}`}>
                  {before}
                  <strong>{change.title}</strong>
                  {after}
                </li>
              );
            })}
          </ul>
          <Button variant="ghost" onClick={dismissChanges}>
            Entendido
          </Button>
        </div>
      )}
    </div>
  );
}
