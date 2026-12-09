"use client";

import { Badge } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { STORE_INFO } from "@/lib/config";
import { formatRanges, getStoreClock } from "@/lib/store-hours";
import styles from "./StoreHours.module.css";
import { useStoreMinute } from "./useStoreMinute";

/**
 * Lista de horarios del local (`STORE_INFO.hours`). Una vez en el navegador marca la fila de hoy
 * con "Hoy" (el servidor no sabe qué día es para quien mira, ver `useStoreMinute`).
 */
export default function StoreHours({
  tone = "default",
  className,
}: {
  tone?: "default" | "inverse";
  className?: string;
}) {
  const minute = useStoreMinute();
  const today = minute === null ? null : getStoreClock(new Date(minute * 60_000)).day;

  return (
    <dl className={cx(styles.list, className)} data-tone={tone}>
      {STORE_INFO.hours.map(({ label, days, ranges }) => {
        const isToday = today !== null && (days as readonly number[]).includes(today);
        return (
          <div key={label} className={styles.row} data-today={isToday ? "true" : undefined}>
            <dt className={styles.label}>
              {label}
              {isToday && (
                <Badge variant={tone === "inverse" ? "accent" : "brand"} className={styles.today}>
                  Hoy
                </Badge>
              )}
            </dt>
            <dd className={styles.time}>{formatRanges(ranges)}</dd>
          </div>
        );
      })}
    </dl>
  );
}
