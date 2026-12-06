import type { HTMLAttributes } from "react";
import styles from "./Badge.module.css";
import { cx } from "./cx";

export type BadgeVariant = "neutral" | "brand" | "accent" | "success" | "error" | "warning";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  /** `accent` (mostaza) lleva siempre texto oscuro; `success`, `error` y `warning` son para estados. */
  variant?: BadgeVariant;
};

/** Etiqueta corta para estados e insignias ("Últimas unidades", "Sin stock", "Nuevo"). */
export default function Badge({ variant = "neutral", className, children, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={cx(styles.badge, styles[variant], className)} data-variant={variant}>
      {children}
    </span>
  );
}
