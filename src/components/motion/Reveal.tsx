"use client";

import { useRef, type CSSProperties, type ElementType, type HTMLAttributes } from "react";
import { cx } from "@/components/ui/cx";
import styles from "./Reveal.module.css";
import { useRevealOnce } from "./useRevealOnce";

export type RevealDirection = "up" | "down" | "left" | "right" | "fade";

export type RevealProps = HTMLAttributes<HTMLElement> & {
  /** Etiqueta que se renderiza. */
  as?: ElementType;
  /** De dónde viene el contenido al aparecer. `fade` solo cambia la opacidad. */
  direction?: RevealDirection;
  /** Espera en ms antes de animar (para encadenar elementos sueltos). */
  delay?: number;
};

/**
 * Hace aparecer a su contenido una sola vez, al entrar al viewport.
 * No envolver lo que ya se ve al cargar la página (héroe, imagen principal): no se animaría y
 * no hace falta. Detalles de la técnica en `useRevealOnce`.
 */
export default function Reveal({
  as: Tag = "div",
  direction = "up",
  delay = 0,
  className,
  style,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useRevealOnce(ref);

  return (
    <Tag
      {...rest}
      ref={ref}
      className={cx(styles.reveal, className)}
      data-direction={direction}
      style={delay ? ({ "--reveal-delay": `${delay}ms`, ...style } as CSSProperties) : style}
    >
      {children}
    </Tag>
  );
}
