"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useReducedMotion } from "@/components/motion";
import styles from "./ProductGallery.module.css";
import ProductImage from "./ProductImage";

/**
 * Imagen grande del detalle con zoom: con mouse se acerca al pasar por encima (hacia donde apunta el
 * puntero) y con un toque, un clic o Enter/Espacio se alterna. Con `prefers-reduced-motion` no hay
 * zoom: se muestra la imagen sola, sin botón.
 */
export default function ProductGallery({ src, alt }: { src: string; alt: string }) {
  const reducedMotion = useReducedMotion();
  const [zoomed, setZoomed] = useState(false);
  const frame = useRef<HTMLButtonElement>(null);

  const image = (
    <ProductImage
      className={styles.image}
      src={src}
      alt={alt}
      width={640}
      height={640}
      sizes="(min-width: 768px) 50vw, 100vw"
      priority
    />
  );

  if (reducedMotion) return <div className={styles.frame}>{image}</div>;

  // El punto hacia el que se acerca sigue al puntero: se escribe directo en el DOM (sin re-render).
  const follow = (event: PointerEvent<HTMLButtonElement>) => {
    const element = frame.current;
    if (!element) return;
    const { left, top, width, height } = element.getBoundingClientRect();
    element.style.setProperty("--zoom-x", `${((event.clientX - left) / width) * 100}%`);
    element.style.setProperty("--zoom-y", `${((event.clientY - top) / height) * 100}%`);
  };

  // `ui-button` deja al botón fuera del estilo heredado de `button` en globals.css (que fuerza el fondo).
  return (
    <button
      ref={frame}
      type="button"
      className={`ui-button ${styles.frame}`}
      aria-label={`Ampliar la imagen de ${alt}`}
      aria-pressed={zoomed}
      data-zoomed={zoomed ? "true" : undefined}
      style={{ "--zoom-x": "50%", "--zoom-y": "50%" } as CSSProperties}
      onClick={() => setZoomed((current) => !current)}
      onPointerMove={follow}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setZoomed(false);
      }}
    >
      {image}
    </button>
  );
}
