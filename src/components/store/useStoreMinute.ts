"use client";

import { useSyncExternalStore } from "react";

const MINUTE_MS = 60_000;

// Se revisa dos veces por minuto: el valor solo cambia (y solo vuelve a renderizar) al pasar de minuto.
function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, MINUTE_MS / 2);
  return () => clearInterval(timer);
}

function getSnapshot() {
  return Math.floor(Date.now() / MINUTE_MS);
}

// El servidor no sabe qué hora es para quien mira: las páginas se generan en el build y quedarían
// con una hora vieja. Se devuelve `null` y el estado recién se calcula en el navegador.
function getServerSnapshot() {
  return null;
}

/**
 * El minuto actual (minutos desde 1970) o `null` en el servidor y durante la hidratación. Sirve para
 * mostrar cosas que dependen de la hora ("Abierto ahora") sin romper la hidratación: el primer
 * render es igual en servidor y cliente y el segundo ya trae la hora real.
 */
export function useStoreMinute(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
