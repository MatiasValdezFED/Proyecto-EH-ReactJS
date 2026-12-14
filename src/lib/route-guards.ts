import { ADMIN_LOGIN_PATH } from "@/lib/admin-paths";
import { isCategorySlug } from "@/lib/categories";
import { isOrderId } from "@/lib/validation/order-id";

/**
 * Rutas que se pueden descartar con un 404 sin consultar la base, antes de que empiece la respuesta.
 *
 * Las páginas tienen un `loading.tsx` (un `<Suspense>`): la respuesta empieza a transmitirse con
 * status 200 antes de que corra `notFound()`, y el status ya no se puede cambiar. Estas comprobaciones
 * van en el proxy (`src/proxy.ts`), que corre antes del render, y son rápidas y sin acceso a datos.
 *
 * No incluye `/item/[id]`: los ids de producto no tienen un formato fijo (ids de Firestore de 20
 * caracteres y UUID para los nuevos), así que saber si existe requiere la base. Un producto
 * inexistente sigue respondiendo 200 con `<meta name="robots" content="noindex">`.
 */
export function shouldReturnNotFound(pathname: string, searchParams: URLSearchParams): boolean {
  const category = /^\/category\/([^/]+)\/?$/.exec(pathname)?.[1];
  if (category !== undefined) return !isCategorySlug(category);

  if (/^\/checkout\/success\/?$/.test(pathname)) {
    const orders = searchParams.getAll("order");
    // Sin `order` (o repetido o vacío) la página vuelve al catálogo: no es una orden inválida.
    if (orders.length !== 1 || orders[0] === "") return false;
    return !isOrderId(orders[0]);
  }

  return false;
}

/** `true` para `/admin` y todo lo que cuelga de él (incluido `/admin/login`). */
export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/**
 * `true` para las rutas del panel que exigen sesión: todo `/admin/**` menos el login (sin esa
 * excepción el login redirigiría a sí mismo). Solo decide si hace falta la cookie de sesión: es una
 * comprobación optimista del proxy; la verificación real va en `requireAdmin()`.
 */
export function isProtectedAdminPath(pathname: string): boolean {
  if (!isAdminPath(pathname)) return false;
  const login = new RegExp(`^${ADMIN_LOGIN_PATH}/?$`);
  return !login.test(pathname);
}
