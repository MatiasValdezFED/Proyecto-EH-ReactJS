import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_LOGIN_PATH } from "@/lib/admin-paths";
import { isAdminPath, isProtectedAdminPath, shouldReturnNotFound } from "@/lib/route-guards";

/**
 * Ruta que ninguna página sirve: reescribir hacia ella hace que Next y Vercel la traten como una URL
 * que no existe y respondan con la 404 del sitio y **status 404**.
 *
 * No se reescribe a `/_not-found` (la ruta interna de esa misma página): en local responde 404, pero
 * en Vercel la sirve como una página prerenderizada normal y el status queda en 200 (EH-59).
 */
export const NOT_FOUND_PATH = "/_ruta-inexistente";

/** Las respuestas del panel no se guardan en ningún caché (del navegador, de un proxy ni del CDN). */
function noStore(response: NextResponse): NextResponse {
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (isAdminPath(pathname)) {
    // Comprobación optimista (EH-67): solo mira que exista la cookie de sesión y nunca consulta la
    // base, porque el proxy corre en cada pedido (también en los prefetch). Una cookie vencida o falsa
    // pasa de acá y la frena `requireAdmin()` en el servidor, que es la verificación real.
    if (isProtectedAdminPath(pathname) && !getSessionCookie(request)) {
      return noStore(NextResponse.redirect(new URL(ADMIN_LOGIN_PATH, request.url)));
    }
    return noStore(NextResponse.next());
  }

  if (shouldReturnNotFound(pathname, searchParams)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

// Solo las rutas que valida `shouldReturnNotFound` y el panel; el resto del sitio no pasa por el proxy.
export const config = {
  matcher: ["/category/:category", "/checkout/success", "/admin/:path*"],
};
