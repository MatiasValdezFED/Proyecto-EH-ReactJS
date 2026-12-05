export const SITE_NAME = "Entre Hilos";
export const SITE_TITLE = "Entre Hilos Mercería";
export const SITE_DESCRIPTION =
  "Mercería familiar: hilos, lanas, tejidos, cierres, elásticos, lencería y tinturas. Armá tu pedido online.";

const LOCAL_URL = "http://localhost:3000";

/**
 * URL base del sitio, para armar enlaces absolutos (Open Graph, sitemap, robots).
 * Sale de `NEXT_PUBLIC_SITE_URL`; si falta, de la URL de producción que Vercel inyecta
 * (`VERCEL_PROJECT_PRODUCTION_URL`, sin protocolo) y, si tampoco está, de `localhost`.
 */
export function getSiteUrl(): URL {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    vercelHost ? `https://${vercelHost}` : undefined,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      return new URL(candidate);
    } catch {
      // Valor mal escrito: se prueba con el siguiente.
    }
  }
  return new URL(LOCAL_URL);
}

/** Convierte una ruta (`/category/lanas`) en una URL absoluta del sitio. */
export function absoluteUrl(path: string): string {
  return new URL(path, getSiteUrl()).toString();
}
