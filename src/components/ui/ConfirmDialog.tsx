"use client";

import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Button from "./Button";
import styles from "./ConfirmDialog.module.css";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type ConfirmDialogProps = {
  /** Mientras es `false` no se dibuja nada. */
  open: boolean;
  onClose: () => void;
  title: string;
  /** Texto de la acción de confirmar; sin él, el diálogo solo informa y tiene un botón de cerrar. */
  confirmLabel?: string;
  onConfirm?: () => void;
  /** Texto del botón que cierra sin hacer nada. */
  cancelLabel?: string;
  /** La acción destruye algo: el botón de confirmar se pinta de rojo. */
  danger?: boolean;
  /** Se está esperando al servidor: bloquea los botones y Escape. */
  busy?: boolean;
  /** Mensaje de error a mostrar dentro del diálogo (se anuncia a los lectores de pantalla). */
  error?: string | null;
  children: ReactNode;
};

/**
 * Diálogo modal para confirmar una acción que no se puede deshacer (EH-74). Es un
 * `role="alertdialog"`: al abrir, el foco va al botón de cancelar (la opción segura) y queda atrapado
 * (Tab y Shift+Tab); Escape o tocar el fondo lo cierran; al cerrar, el foco vuelve a quien lo abrió.
 * Mientras está abierto la página no se desplaza. Se dibuja en `document.body`.
 */
export default function ConfirmDialog({
  open,
  onClose,
  title,
  confirmLabel,
  onConfirm,
  cancelLabel = "Cancelar",
  danger = false,
  busy = false,
  error = null,
  children,
}: ConfirmDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const requestClose = useEffectEvent(() => {
    if (!busy) onClose();
  });

  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== "Tab" || !panel) return;

      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      // Si quien lo abrió ya no existe (por ejemplo, se eliminó su fila), el foco queda en la página.
      if (opener?.isConnected) opener.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className={styles.root}>
      <div className={styles.backdrop} onClick={() => !busy && onClose()} aria-hidden="true" />
      <div
        ref={panelRef}
        className={styles.panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <div id={descriptionId} className={styles.text}>
          {children}
        </div>
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <button
            ref={cancelRef}
            type="button"
            className={styles.cancel}
            disabled={busy}
            onClick={onClose}
          >
            {cancelLabel}
          </button>
          {confirmLabel && onConfirm && (
            <Button
              type="button"
              className={danger ? styles.danger : undefined}
              loading={busy}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
