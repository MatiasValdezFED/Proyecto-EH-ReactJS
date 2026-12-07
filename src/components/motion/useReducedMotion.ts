"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== "function") return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getSnapshot() {
  return typeof window.matchMedia === "function" && window.matchMedia(QUERY).matches;
}

// En el servidor no se conoce la preferencia: se asume "sin preferencia". Ningún componente
// renderiza distinto según este valor (solo lo usan efectos), así que no hay desajuste de hidratación.
function getServerSnapshot() {
  return false;
}

/**
 * `true` si la persona pidió menos movimiento (`prefers-reduced-motion: reduce`).
 * Es la única fuente de esta preferencia en JavaScript; el CSS la aplica con la regla global de
 * `globals.css`. Se actualiza si la persona cambia el ajuste con la página abierta.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
