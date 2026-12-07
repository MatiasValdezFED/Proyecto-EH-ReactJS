"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}

/**
 * `true` cuando la página se desplazó más de `threshold` px. Solo vuelve a renderizar al cruzar
 * el umbral (el valor es un booleano), no en cada evento de scroll.
 */
export function useScrolled(threshold = 8): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.scrollY > threshold,
    () => false,
  );
}
