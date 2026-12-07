"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import styles from "./Button.module.css";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

type CommonProps = {
  /** `primary` para la acción principal de la pantalla, `secondary` para las alternativas. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Muestra un indicador y bloquea la acción mientras se espera una respuesta. */
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> & { href?: undefined };

type ButtonAsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps | "href"> & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

/**
 * Botón del sistema de diseño. Es componente de cliente porque con `href` le pasa un `onClick` a `Link`
 * (no se puede hacer desde un Server Component, como el héroe de la home). Con `href` se renderiza como enlace de Next (`<a>`) con el mismo
 * aspecto; sin `href`, como `<button type="button">`.
 */
export default function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    loading = false,
    fullWidth = false,
    className,
    children,
    ...rest
  } = props;

  const classes = cx(
    "ui-button",
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    loading && styles.loading,
    className,
  );
  const dataAttributes = {
    "data-variant": variant,
    "data-size": size,
    "data-loading": loading ? "true" : undefined,
  };
  const content = (
    <>
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {children}
    </>
  );

  if ("href" in rest && rest.href !== undefined) {
    const { href, onClick, ...anchorProps } = rest;
    // Un enlace no tiene `disabled`: mientras carga se anula el clic y se saca del orden de tabulación.
    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
      if (loading) {
        event.preventDefault();
        return;
      }
      onClick?.(event);
    };
    return (
      <Link
        {...anchorProps}
        href={href}
        className={classes}
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        tabIndex={loading ? -1 : anchorProps.tabIndex}
        onClick={handleClick}
        {...dataAttributes}
      >
        {content}
      </Link>
    );
  }

  const { type = "button", disabled, ...buttonProps } = rest as ButtonAsButton;
  return (
    <button
      {...buttonProps}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...dataAttributes}
    >
      {content}
    </button>
  );
}
