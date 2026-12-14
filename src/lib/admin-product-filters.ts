import { z } from "zod";
import { ADMIN_PRODUCTS_PATH } from "@/lib/admin-paths";
import { normalizeQuery } from "@/lib/catalog-search";
import { CATEGORY_SLUGS, type CategorySlug } from "@/lib/categories";

/**
 * Filtros de la lista de productos del panel (EH-71). Viven en la URL (`?q=&category=&status=&sort=
 * &page=`), así que los puede escribir cualquiera: se validan con Zod y un valor inválido se ignora
 * y se usa el default, nunca falla. Sin dependencias de servidor: los usa también el cliente.
 */

/** Productos por página. */
export const ADMIN_PRODUCTS_PAGE_SIZE = 20;

/** Tope de la página pedida: evita un `offset` enorme con una URL inventada. */
const MAX_PAGE = 10_000;

export const ADMIN_PRODUCT_SORTS = ["recent", "name", "stock-asc"] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];
export const DEFAULT_ADMIN_PRODUCT_SORT: AdminProductSort = "recent";

export const ADMIN_PRODUCT_SORT_LABELS: Record<AdminProductSort, string> = {
  recent: "Más recientes",
  name: "Nombre (A-Z)",
  "stock-asc": "Menos stock",
};

export const ADMIN_PRODUCT_STATUSES = ["published", "hidden"] as const;
export type AdminProductStatus = (typeof ADMIN_PRODUCT_STATUSES)[number];

export const ADMIN_PRODUCT_STATUS_LABELS: Record<AdminProductStatus, string> = {
  published: "Publicados",
  hidden: "Ocultos",
};

export type AdminProductFilters = {
  /** Texto a buscar en el nombre (sin distinguir mayúsculas). */
  query: string | undefined;
  category: CategorySlug | undefined;
  status: AdminProductStatus | undefined;
  sort: AdminProductSort;
  /** Empieza en 1. La consulta la recorta si se pasa del final. */
  page: number;
};

const adminProductFiltersSchema = z.object({
  q: z.string().transform(normalizeQuery).catch(undefined),
  category: z.enum(CATEGORY_SLUGS).optional().catch(undefined),
  status: z.enum(ADMIN_PRODUCT_STATUSES).optional().catch(undefined),
  sort: z.enum(ADMIN_PRODUCT_SORTS).catch(DEFAULT_ADMIN_PRODUCT_SORT),
  // Solo dígitos: `Number(["2"])` daría 2 y un parámetro repetido no debe colarse como válido.
  page: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(MAX_PAGE))
    .catch(1),
});

export function parseAdminProductFilters(
  raw: Record<string, string | string[] | undefined>,
): AdminProductFilters {
  const { q, category, status, sort, page } = adminProductFiltersSchema.parse(raw);
  return { query: q, category, status, sort, page };
}

/** `true` si hay algo que limpiar: una búsqueda, una categoría o un estado (el orden no cuenta). */
export function hasActiveFilters({
  query,
  category,
  status,
}: Pick<AdminProductFilters, "query" | "category" | "status">): boolean {
  return query !== undefined || category !== undefined || status !== undefined;
}

/** Arma la URL de la lista; omite los valores por defecto para que quede limpia. */
export function buildAdminProductsHref(
  filters: Partial<AdminProductFilters> = {},
  pathname: string = ADMIN_PRODUCTS_PATH,
): string {
  const { query, category, status, sort, page } = filters;
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (category) params.set("category", category);
  if (status) params.set("status", status);
  if (sort && sort !== DEFAULT_ADMIN_PRODUCT_SORT) params.set("sort", sort);
  if (page && page > 1) params.set("page", String(page));
  const search = params.toString();
  return search === "" ? pathname : `${pathname}?${search}`;
}
