import type { ReactNode } from "react";
import styles from "./PageHeader.module.css";

/**
 * Título de cada pantalla del panel, con una línea de explicación en lenguaje simple y, si hace
 * falta, la acción principal de la pantalla (por ejemplo, "Cargar producto").
 */
export default function PageHeader({
  title,
  text,
  actions,
}: {
  title: string;
  text?: string;
  actions?: ReactNode;
}) {
  return (
    <header className={styles.header}>
      <div>
        <h1 className={styles.title}>{title}</h1>
        {text && <p className={styles.text}>{text}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
