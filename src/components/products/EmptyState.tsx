import { Button } from "@/components/ui";
import styles from "./EmptyState.module.css";

/** Estado explícito para una lista sin productos (nunca un spinner infinito). */
export default function EmptyState({
  message,
  hint,
  showCatalogLink = false,
  action,
}: {
  message: string;
  /** Línea de apoyo debajo del mensaje (qué probar). */
  hint?: string;
  showCatalogLink?: boolean;
  /** Acción para salir del estado vacío (p. ej. limpiar la búsqueda). */
  action?: { href: string; label: string };
}) {
  return (
    <div className={styles.empty}>
      <svg
        className={styles.icon}
        viewBox="0 0 64 64"
        width="64"
        height="64"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {/* Ovillo de lana con un hilo suelto. */}
        <circle cx="30" cy="30" r="20" />
        <path d="M12 38c10-4 22-18 34-16M14 24c12 2 22 12 28 24M22 12c4 10 2 24-4 32" />
        <path d="M50 50c4 2 8 6 8 10" />
      </svg>
      <p className={styles.message}>{message}</p>
      {hint && <p className={styles.hint}>{hint}</p>}
      {(action || showCatalogLink) && (
        <div className={styles.actions}>
          {action && <Button href={action.href}>{action.label}</Button>}
          {showCatalogLink && (
            <Button href="/" variant={action ? "secondary" : "primary"}>
              Ver el catálogo completo
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
