"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@/components/motion";

/** Espera, después de la carga de la página, antes de pedir el video. */
export const VIDEO_DELAY_MS = 1500;

/**
 * Video de fondo del héroe (1 MB, 720p, sin audio). Se pide recién `VIDEO_DELAY_MS` después de que la página terminó
 * de cargar, así que no compite por el ancho de banda con la imagen de portada (que es el LCP) ni
 * con el resto de los recursos, y aparece con un fundido cuando empieza a reproducirse. Con `prefers-reduced-motion`
 * no se carga: queda la imagen.
 */
export default function HeroVideo({ src, className }: { src: string; className?: string }) {
  const [ready, setReady] = useState(false);
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      timer = setTimeout(() => setReady(true), VIDEO_DELAY_MS);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      clearTimeout(timer);
    };
  }, []);

  if (!ready || reducedMotion) return null;

  return (
    <video
      className={className}
      data-playing={playing}
      muted
      autoPlay
      loop
      playsInline
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}
