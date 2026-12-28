/**
 * Defensa contra CSRF para los Route Handlers (EH-77). Next ya compara `Origin` con `Host` en las
 * Server Actions, pero **no** en los Route Handlers: ahí lo tenemos que hacer nosotros. La cookie de
 * sesión es `SameSite=Lax` (el navegador no la manda en un POST entre sitios), y esto es la segunda
 * barrera: aunque esa cookie se mandara, el pedido se rechaza si no viene de nuestro propio sitio.
 *
 * Regla: si el pedido trae evidencia de venir de otro sitio, se rechaza.
 *  - `Origin` presente: su host tiene que ser el del pedido (`X-Forwarded-Host` o `Host`).
 *  - Sin `Origin`: `Sec-Fetch-Site` no puede ser `cross-site` ni `same-site` (otro subdominio).
 *  - Sin ninguno de los dos no es un navegador (curl, un script): no trae la cookie de nadie, y
 *    la autenticación igual lo frena.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (origin !== null) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      // `Origin: null` (iframe con sandbox, redirección entre sitios) o algo ilegible.
      return false;
    }
    const host =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      new URL(request.url).host;
    return originHost === host;
  }

  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite === null || fetchSite === "same-origin" || fetchSite === "none";
}
