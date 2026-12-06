import type { HTMLAttributes } from "react";
import styles from "./Card.module.css";
import { cx } from "./cx";

export type CardPadding = "none" | "sm" | "md" | "lg";
export type CardTone = "surface" | "tint";

export type CardProps = HTMLAttributes<HTMLElement> & {
  /** Elemento HTML a renderizar: `article` para un producto, `li` dentro de una lista, etc. */
  as?: "div" | "article" | "section" | "aside" | "li";
  padding?: CardPadding;
  /** `tint` usa la superficie rosada para ilustraciones y destacados. */
  tone?: CardTone;
  /** Sube 2 px y acentúa la sombra al pasar el mouse (para tarjetas que son un enlace). */
  interactive?: boolean;
};

/** Superficie con radio y sombra suave. Sin lógica: el contenido lo decide cada pantalla. */
export default function Card({
  as: Tag = "div",
  padding = "md",
  tone = "surface",
  interactive = false,
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      {...rest}
      className={cx(
        styles.card,
        styles[`padding-${padding}`],
        tone === "tint" && styles.tint,
        interactive && styles.interactive,
        className,
      )}
      data-tone={tone}
      data-padding={padding}
      data-interactive={interactive ? "true" : undefined}
    >
      {children}
    </Tag>
  );
}
