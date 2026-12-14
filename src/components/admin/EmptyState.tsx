import { Card } from "@/components/ui";
import styles from "./EmptyState.module.css";

/** Pantalla o lista sin nada para mostrar: explica qué falta y, si corresponde, ofrece el paso siguiente. */
export default function EmptyState({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  /** Acción sugerida (un botón o un enlace). */
  children?: React.ReactNode;
}) {
  return (
    <Card as="section" tone="tint" padding="lg" className={styles.empty}>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.text}>{text}</p>
      {children}
    </Card>
  );
}
