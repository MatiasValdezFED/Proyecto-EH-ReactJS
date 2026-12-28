/**
 * Encabezados de seguridad de todo el sitio (EH-77). Se declaran acá, sin depender de Next, para
 * poder probarlos; `next.config.ts` los aplica a todas las rutas.
 *
 * **CSP sin nonce, a propósito.** Un nonce obliga a renderizar cada página en cada pedido
 * (`connection()`), y con eso la tienda pierde la generación estática y la caché del CDN: es un costo
 * de rendimiento muy alto para un sitio de catálogo. Por eso `script-src` lleva `'unsafe-inline'`
 * (Next inyecta scripts en línea para hidratar). La política igual cierra lo importante: nada de
 * `<object>`, `<base>` ni formularios hacia afuera, ningún sitio puede enmarcar la tienda, y las
 * imágenes, los pedidos de red y los marcos solo van a los orígenes que la tienda usa. Lo que se
 * decidió no endurecer (nonce) está documentado en `docs/seguridad/revision-eh-77.md`.
 *
 * Orígenes permitidos y por qué:
 *  - `*.public.blob.vercel-storage.com`: fotos de productos (EH-69).
 *  - `lh3.googleusercontent.com`: foto de perfil de quien ingresa con Google (EH-66).
 *  - `vercel.com` en `connect-src`: el SDK de Vercel Blob sube la foto desde el navegador a
 *    `https://vercel.com/api/blob` (EH-69).
 *  - `www.google.com` en `frame-src`: el mapa embebido de "Nosotros".
 */

export type SecurityHeader = { key: string; value: string };

type Options = {
  /** `next dev`: React necesita `eval` y el recargado en caliente usa WebSocket. */
  isDev?: boolean;
  /** Preview Deployment de Vercel: la barra de comentarios de Vercel carga recursos de `vercel.live`. */
  isPreview?: boolean;
};

const BLOB_IMAGES = "https://*.public.blob.vercel-storage.com";
const GOOGLE_AVATARS = "https://lh3.googleusercontent.com";

export function buildContentSecurityPolicy({ isDev = false, isPreview = false }: Options = {}) {
  const toolbar = isPreview ? " https://vercel.live" : "";
  const directives: Record<string, string> = {
    "default-src": "'self'",
    "script-src": `'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${toolbar}`,
    "style-src": `'self' 'unsafe-inline'${toolbar}`,
    "img-src": `'self' data: blob: ${BLOB_IMAGES} ${GOOGLE_AVATARS}${isPreview ? " https://vercel.live https://vercel.com" : ""}`,
    "media-src": "'self'",
    "font-src": `'self'${isPreview ? " https://vercel.live https://assets.vercel.com" : ""}`,
    "connect-src": `'self' https://vercel.com${isDev ? " ws:" : ""}${isPreview ? " https://vercel.live wss://*.pusher.com https://*.pusher.com" : ""}`,
    "frame-src": `https://www.google.com${isPreview ? " https://vercel.live" : ""}`,
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
  };
  // `upgrade-insecure-requests` rompe `http://localhost` en algunos navegadores: solo fuera de dev.
  const policy = Object.entries(directives).map(([name, value]) => `${name} ${value}`);
  if (!isDev) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function buildSecurityHeaders(options: Options = {}): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    { key: "Content-Security-Policy", value: buildContentSecurityPolicy(options) },
    // Cinturón y tirantes de `frame-ancestors` para navegadores que no la entienden.
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    },
  ];
  // HSTS solo sirve por HTTPS: en `next dev` (http://localhost) no se manda.
  if (!options.isDev) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains",
    });
  }
  return headers;
}
