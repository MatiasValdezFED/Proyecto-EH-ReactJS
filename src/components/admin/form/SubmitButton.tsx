"use client";

import type { ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui";

type SubmitButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Texto mientras se envía ("Guardando..."). Sin él se mantiene el texto de siempre. */
  pendingLabel?: string;
  /**
   * Fuerza el estado de carga. Sin esto se toma del `<form>` que lo contiene (`action` con una
   * Server Action); con un `onSubmit` propio hay que pasarlo.
   */
  loading?: boolean;
};

/** Botón de envío con estado de carga: bloquea el reenvío y muestra el indicador mientras se espera. */
export default function SubmitButton({
  pendingLabel,
  loading,
  children,
  ...rest
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const isLoading = loading ?? pending;
  return (
    <Button {...rest} type="submit" loading={isLoading}>
      {isLoading && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
