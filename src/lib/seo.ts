import type { Metadata } from "next";
import { SITE_NAME } from "./site";

export const MAX_DESCRIPTION_LENGTH = 160;

/** Imagen de marca (`src/app/opengraph-image.png`) para las páginas sin imagen propia. */
export const DEFAULT_OG_IMAGE = "/opengraph-image.png";

// WhatsApp, LinkedIn y Facebook no muestran SVG en la vista previa del enlace.
const RASTER_IMAGE = /\.(png|jpe?g|webp|gif)(\?.*)?$/i;

/** Imagen para la vista previa de un producto: la suya si es raster y, si no, la de la marca. */
export function ogImageFor(imageUrl: string): string {
  return RASTER_IMAGE.test(imageUrl) ? imageUrl : DEFAULT_OG_IMAGE;
}

/** Recorta un texto a `max` caracteres (con "…" al final) cortando en una palabra entera. */
export function truncateDescription(text: string, max = MAX_DESCRIPTION_LENGTH): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;

  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  // Si no hay un espacio razonable, se corta en seco.
  const base = lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut;
  return `${base.trimEnd()}…`;
}

/**
 * Open Graph de una página. Next reemplaza el objeto `openGraph` del layout (no lo mezcla),
 * así que cada página repite el idioma, el tipo, el nombre del sitio y la imagen
 * (por defecto, la de la marca).
 */
export function buildOpenGraph(input: {
  title: string;
  description?: string;
  images?: string[];
}): NonNullable<Metadata["openGraph"]> {
  return {
    type: "website",
    locale: "es_AR",
    siteName: SITE_NAME,
    title: input.title,
    description: input.description,
    images: input.images ?? [DEFAULT_OG_IMAGE],
  };
}
