/** Lógica pura de búsqueda y orden del catálogo (sin acceso a datos, se puede usar en el cliente). */

export const SORT_OPTIONS = ["name", "price-asc", "price-desc"] as const;
export type CatalogSort = (typeof SORT_OPTIONS)[number];

export const DEFAULT_SORT: CatalogSort = "name";

export const SORT_LABELS: Record<CatalogSort, string> = {
  name: "Nombre (A-Z)",
  "price-asc": "Precio: menor a mayor",
  "price-desc": "Precio: mayor a menor",
};

export const MAX_QUERY_LENGTH = 100;

/** Recorta espacios y largo (100 caracteres); devuelve `undefined` si no queda nada que buscar. */
export function normalizeQuery(raw: string): string | undefined {
  // `Array.from` cuenta caracteres y no unidades UTF-16: no parte un emoji a la mitad.
  const clipped = Array.from(raw.trim()).slice(0, MAX_QUERY_LENGTH).join("").trim();
  return clipped === "" ? undefined : clipped;
}

/** Escapa `\`, `%` y `_` para que el término se busque literal dentro de un `LIKE`/`ILIKE`. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}

/** Patrón `ILIKE` para "contiene": el término normalizado, escapado y rodeado de `%`. */
export function toContainsPattern(query: string): string | undefined {
  const normalized = normalizeQuery(query);
  return normalized === undefined ? undefined : `%${escapeLike(normalized)}%`;
}

/** Arma la URL del catálogo; omite los valores por defecto para que la URL quede limpia. */
export function buildCatalogHref(
  pathname: string,
  { query, sort }: { query?: string; sort?: CatalogSort },
): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (sort && sort !== DEFAULT_SORT) params.set("sort", sort);
  const search = params.toString();
  return search === "" ? pathname : `${pathname}?${search}`;
}
