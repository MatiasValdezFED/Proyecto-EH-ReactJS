import { NextResponse, type NextRequest } from "next/server";
import { shouldReturnNotFound } from "@/lib/route-guards";

/** Una ruta que no existe: Next la resuelve con la página 404 del sitio y status 404. */
const NOT_FOUND_PATH = "/_not-found";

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
