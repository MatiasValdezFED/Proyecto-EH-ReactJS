import { z } from "zod";
import { DEFAULT_SORT, normalizeQuery, SORT_OPTIONS, type CatalogSort } from "@/lib/catalog-search";

/**
 * `searchParams` del catálogo. Vienen de la URL, así que los puede escribir cualquiera: un valor
 * inválido (orden desconocido, parámetro repetido, vacío) se ignora y se usa el default, nunca falla.
 */
const catalogSearchParamsSchema = z.object({
  q: z.string().transform(normalizeQuery).catch(undefined),
  sort: z.enum(SORT_OPTIONS).catch(DEFAULT_SORT),
});

export type CatalogSearchParams = { query: string | undefined; sort: CatalogSort };

export function parseCatalogSearchParams(
  raw: Record<string, string | string[] | undefined>,
): CatalogSearchParams {
  const { q, sort } = catalogSearchParamsSchema.parse(raw);
  return { query: q, sort };
}
