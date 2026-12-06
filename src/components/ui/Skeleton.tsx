import type { CSSProperties, HTMLAttributes } from "react";
import styles from "./Skeleton.module.css";
import { cx } from "./cx";

export type SkeletonShape = "text" | "rect" | "circle";

export type SkeletonProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** `text` imita una línea de texto, `rect` un bloque (imagen, tarjeta) y `circle` un avatar o ícono. */
  shape?: SkeletonShape;
  /** Número (px) o cualquier medida CSS (`"60%"`, `"12rem"`). */
  width?: number | string;
  height?: number | string;
};

/**
 * Marcador de posición mientras llega el contenido. Es decorativo (`aria-hidden`): la pantalla que
 * lo usa debe avisar la carga a los lectores de pantalla (por ejemplo con `aria-busy` en la región).
 */
export default function Skeleton({
  shape = "text",
  width,
  height,
  className,
  style,
  ...rest
}: SkeletonProps) {
  const sizeStyle: CSSProperties = { width, height, ...style };
  return (
    <span
      {...rest}
      aria-hidden="true"
      className={cx(styles.skeleton, styles[shape], className)}
      data-shape={shape}
      style={sizeStyle}
    />
  );
}
