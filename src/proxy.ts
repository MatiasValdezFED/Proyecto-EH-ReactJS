import { NextResponse, type NextRequest } from "next/server";
import { shouldReturnNotFound } from "@/lib/route-guards";

/**
 * Ruta que ninguna página sirve: reescribir hacia ella hace que Next y Vercel la traten como una URL
 * que no existe y respondan con la 404 del sitio y **status 404**.
 *
 * No se reescribe a `/_not-found` (la ruta interna de esa misma página): en local responde 404, pero
 * en Vercel la sirve como una página prerenderizada normal y el status queda en 200 (EH-59).
 */
export const NOT_FOUND_PATH = "/_ruta-inexistente";

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (shouldReturnNotFound(pathname, searchParams)) {
    return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url));
  }
  return NextResponse.next();
}

// Solo las rutas que valida `shouldReturnNotFound`; el resto del sitio no pasa por el proxy.
export const config = {
  matcher: ["/category/:category", "/checkout/success"],
};
