"use client";

import {
  Children,
  isValidElement,
  useRef,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
} from "react";
import { cx } from "@/components/ui/cx";
import styles from "./Stagger.module.css";
import { useRevealOnce } from "./useRevealOnce";

/** Tope de elementos que escalonan su espera: en listas largas el resto aparece junto al último. */
export const STAGGER_MAX_STEPS = 8;

export type StaggerProps = HTMLAttributes<HTMLElement> & {
  /** Etiqueta del contenedor (por ejemplo `ul`). */
  as?: ElementType;
  /** Etiqueta que envuelve a cada hijo (por ejemplo `li` si el contenedor es `ul`). */
  itemAs?: ElementType;
  /** Espera en ms entre un elemento y el siguiente. */
  step?: number;
};

/**
 * Hace aparecer una lista de elementos uno tras otro cuando el contenedor entra al viewport,
 * una sola vez. Cada hijo queda envuelto en `itemAs`; los hijos vacíos (`null`, `false`) se omiten.
 */
export default function Stagger({
  as: Tag = "div",
  itemAs: Item = "div",
  step = 60,
  className,
  style,
  children,
  ...rest
}: StaggerProps) {
  const ref = useRef<HTMLElement>(null);
  useRevealOnce(ref);

  const items = Children.toArray(children);

  return (
    <Tag
      {...rest}
      ref={ref}
      className={cx(styles.stagger, className)}
      style={{ "--stagger-step": `${step}ms`, ...style } as CSSProperties}
    >
      {items.map((child, index) => (
        <Item
          key={isValidElement(child) && child.key !== null ? child.key : index}
          className={styles.item}
          style={{ "--stagger-index": Math.min(index, STAGGER_MAX_STEPS) } as CSSProperties}
        >
          {child}
        </Item>
      ))}
    </Tag>
  );
}
