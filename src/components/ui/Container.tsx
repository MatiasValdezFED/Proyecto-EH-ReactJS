import type { HTMLAttributes } from "react";
import styles from "./Container.module.css";
import { cx } from "./cx";

export type ContainerSize = "default" | "narrow";

export type ContainerProps = HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "main" | "header" | "footer" | "nav";
  /** `default` llega a 1320 px; `narrow` a 720 px (textos, formularios). */
  size?: ContainerSize;
};

/** Centra el contenido con el ancho máximo del sitio y el margen lateral (`--page-gutter`). */
export default function Container({
  as: Tag = "div",
  size = "default",
  className,
  children,
  ...rest
}: ContainerProps) {
  return (
    <Tag
      {...rest}
      className={cx(styles.container, size === "narrow" && styles.narrow, className)}
      data-size={size}
    >
      {children}
    </Tag>
  );
}
