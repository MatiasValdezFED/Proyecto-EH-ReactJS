"use client";

import { FaXmark } from "react-icons/fa6";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import styles from "./Drawer.module.css";
import { cx } from "./cx";
import IconButton from "./IconButton";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Solo se necesita saber si ya se montó en el navegador (el portal no existe en el servidor).
const subscribeNothing = () => () => {};

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  /** Título visible; también es el nombre accesible del panel. */
  title: string;
  /** Desde qué borde entra. */
  side?: "left" | "right";
  id?: string;
  children: ReactNode;
  /** Zona fija al pie del panel (por ejemplo, el total y los botones del mini-carrito). */
  footer?: ReactNode;
};

/**
 * Panel lateral modal (menú móvil, mini-carrito). El cuerpo se desplaza por su cuenta; el `footer`
 * opcional queda fijo al pie. Se dibuja en `document.body` para no depender
 * de los contextos de apilamiento del encabezado.
 *
 * Accesibilidad: es un `role="dialog"` modal; el foco entra al abrir, queda atrapado (Tab y
 * Shift+Tab) y vuelve al elemento que lo abrió al cerrar; Esc y tocar el fondo lo cierran; mientras
 * está abierto la página no se desplaza. Cerrado, queda `inert` y oculto a lectores de pantalla.
 * La animación (solo `transform` y `opacity`) la anula la regla global de `prefers-reduced-motion`.
 */
export default function Drawer({
  open,
  onClose,
  title,
  side = "right",
  id,
  children,
  footer,
}: DrawerProps) {
  const mounted = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const requestClose = useEffectEvent(onClose);

  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.querySelector<HTMLElement>(FOCUSABLE)?.focus();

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
      opener?.focus();
    };
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <div
      className={cx(styles.root, side === "left" && styles.left)}
      data-open={open}
      data-side={side}
      aria-hidden={!open}
      inert={!open}
    >
      <div className={styles.backdrop} onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id={id}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <IconButton label="Cerrar" onClick={onClose}>
            <FaXmark />
          </IconButton>
        </div>
        <div className={styles.body}>{children}</div>
        {footer ? <div className={styles.footer}>{footer}</div> : null}
      </div>
    </div>,
    document.body,
  );
}
