"use client";

import { useLayoutEffect, type RefObject } from "react";
import { useReducedMotion } from "./useReducedMotion";

/** Atributo que leen los CSS Modules: `hidden` antes de entrar al viewport, `shown` después. */
export const REVEAL_ATTRIBUTE = "reveal";

/**
 * Marca el elemento para que aparezca la primera vez que entra al viewport (y solo esa vez).
 *
 * Decisiones de diseño:
 * - El HTML del servidor llega **visible**. El estado oculto se aplica recién al montar, y solo a
 *   lo que está por debajo de la pantalla: así lo que se ve al cargar (incluido el LCP) nunca
 *   parte de `opacity: 0`, y sin JavaScript la página se lee completa.
 * - El atributo se escribe directo en el DOM (no con estado de React): no hay re-renders ni
 *   desajuste de hidratación.
 * - Con `prefers-reduced-motion: reduce` no se oculta nada y no se crea el observador.
 * - Solo se animan `opacity` y `transform`, por lo que no hay saltos de layout (CLS).
 */
export function useRevealOnce(ref: RefObject<HTMLElement | null>) {
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || reducedMotion || typeof IntersectionObserver === "undefined") return;

    const { top, bottom } = element.getBoundingClientRect();
    if (top < window.innerHeight && bottom > 0) return; // ya se ve: queda como está

    element.dataset[REVEAL_ATTRIBUTE] = "hidden";
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          element.dataset[REVEAL_ATTRIBUTE] = "shown";
          observer.disconnect();
        }
      },
      // Espera a que entre un poco en pantalla: así el movimiento se ve y no ocurre en el borde.
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      delete element.dataset[REVEAL_ATTRIBUTE];
    };
  }, [ref, reducedMotion]);
}
