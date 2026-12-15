"use client";

import Image from "next/image";
import { useState } from "react";
import { FALLBACK_IMAGE_URL } from "@/lib/images/validation";

/** Imagen local que se muestra cuando la foto de un producto no carga. */
export const FALLBACK_IMAGE = FALLBACK_IMAGE_URL;

type ProductImageProps = {
  src: string;
  alt: string;
  className?: string;
  width: number;
  height: number;
  sizes?: string;
  /** Para la imagen principal de la página (LCP): se pide primero y sin carga diferida. */
  priority?: boolean;
};

export default function ProductImage({ src, alt, ...props }: ProductImageProps) {
  // Guarda el `src` que falló (no un booleano) para que cambiar de producto reintente la carga.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <Image
      {...props}
      alt={alt}
      src={failedSrc === src ? FALLBACK_IMAGE : src}
      onError={() => setFailedSrc(src)}
    />
  );
}
