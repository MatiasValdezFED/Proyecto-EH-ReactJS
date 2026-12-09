"use client";

import { getStoreStatus } from "@/lib/store-hours";
import { cx } from "@/components/ui/cx";
import styles from "./StoreStatus.module.css";
import { useStoreMinute } from "./useStoreMinute";

/**
 * "Abierto ahora · Cierra a las 13:00" / "Cerrado · Abre mañana a las 9:00", calculado con el
 * horario de `STORE_INFO` en hora de Argentina. Se calcula en el navegador (ver `useStoreMinute`);
 * hasta entonces ocupa su lugar vacío para que la página no se mueva al aparecer.
 */
export default function StoreStatus({
  tone = "default",
  className,
}: {
  /** `inverse` para usarlo sobre el fondo de marca (el footer). */
  tone?: "default" | "inverse";
  className?: string;
}) {
  const minute = useStoreMinute();
  const status = minute === null ? null : getStoreStatus(new Date(minute * 60_000));

  return (
    <p
      className={cx(styles.status, className)}
      data-tone={tone}
      data-state={status ? (status.open ? "open" : "closed") : "pending"}
    >
      {status && (
        <>
          <span className={styles.head}>
            <span className={styles.dot} aria-hidden="true" />
            <strong>{status.label}</strong>
          </span>
          {status.detail && <span className={styles.detail}>{status.detail}</span>}
        </>
      )}
    </p>
  );
}
