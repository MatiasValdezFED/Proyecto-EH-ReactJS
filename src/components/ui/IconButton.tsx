import type { ComponentPropsWithRef, ReactNode } from "react";
import styles from "./IconButton.module.css";
import { cx } from "./cx";

export type IconButtonProps = Omit<ComponentPropsWithRef<"button">, "aria-label"> & {
  /** Nombre accesible: el botón solo muestra un ícono. */
  label: string;
  /** El ícono; se oculta a los lectores de pantalla (el nombre lo da `label`). */
  children: ReactNode;
};

/** Botón redondo de 44 px (área táctil mínima) que solo lleva un ícono. */
export default function IconButton({
  label,
  type = "button",
  className,
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-label={label}
      className={cx("ui-button", styles.iconButton, className)}
    >
      <span className={styles.icon} aria-hidden="true">
        {children}
      </span>
    </button>
  );
}
