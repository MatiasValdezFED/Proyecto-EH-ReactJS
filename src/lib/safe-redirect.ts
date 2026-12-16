/**
 * Destino de retorno tras ingresar (EH-66). Viaja en la URL (`/ingresar?volver=...`), así que es un
 * dato que controla quien arma el enlace: solo se acepta una ruta relativa del propio sitio. Cualquier
 * otra cosa (otro dominio, `//host`, `/\host`, `javascript:`, caracteres de control) cae a la home.
 * Evita el _open redirect_: un enlace de nuestro sitio nunca debe terminar en uno ajeno.
 */
export const DEFAULT_RETURN_PATH = "/";

/** Parámetro de la URL que lleva el destino de retorno. */
export const RETURN_PARAM = "volver";

/** Páginas a las que no se vuelve: devolverían a la pantalla de ingreso en bucle. */
const NO_RETURN_PREFIXES = ["/ingresar", "/api/"];

// Un origen inventado para resolver la ruta: si el resultado cambia de origen, no era relativa.
const PLACEHOLDER_ORIGIN = "https://sitio.invalid";

const MAX_LENGTH = 512;

export function safeReturnPath(value: unknown, fallback: string = DEFAULT_RETURN_PATH): string {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || raw.length === 0 || raw.length > MAX_LENGTH) return fallback;
  // Debe empezar con una sola barra: `//host` y `/\host` los resuelven como otro dominio.
  if (raw[0] !== "/" || raw[1] === "/" || raw[1] === "\\") return fallback;
  // Sin barras invertidas ni caracteres de control (los navegadores los normalizan o ignoran).
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return fallback;

  let url: URL;
  try {
    url = new URL(raw, PLACEHOLDER_ORIGIN);
  } catch {
    return fallback;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
  if (
    NO_RETURN_PREFIXES.some(
      (prefix) => url.pathname === prefix.replace(/\/$/, "") || url.pathname.startsWith(prefix),
    )
  ) {
    return fallback;
  }
  return `${url.pathname}${url.search}`;
}

/** Arma `/ingresar?volver=<ruta>` para el enlace "Ingresar" (la ruta se vuelve a validar al usarla). */
export function loginHref(currentPath: string | null | undefined): string {
  const path = safeReturnPath(currentPath);
  return path === DEFAULT_RETURN_PATH
    ? "/ingresar"
    : `/ingresar?${RETURN_PARAM}=${encodeURIComponent(path)}`;
}
