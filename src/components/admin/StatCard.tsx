import { Card } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import styles from "./StatCard.module.css";

export type StatTone = "neutral" | "warning" | "error";

/**
 * Contador del resumen ("12 · Productos"). `tone` pinta el número cuando hay algo que atender, y
 * `note` lo explica con palabras (el color solo no alcanza).
 */
export default function StatCard({
  label,
  value,
  note,
  tone = "neutral",
}: {
  label: string;
  value: number;
  note?: string;
  tone?: StatTone;
}) {
  return (
    <Card as="li" padding="md" className={styles.card}>
      <span className={cx(styles.value, tone !== "neutral" && styles[tone])} data-tone={tone}>
        {value}
      </span>
      <span className={styles.label}>{label}</span>
      {note && <span className={styles.note}>{note}</span>}
    </Card>
  );
}
