import "server-only";
import { and, asc, desc, eq, gt, ilike, inArray, ne, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import type { CategorySlug } from "@/lib/categories";
import { DEFAULT_SORT, toContainsPattern, type CatalogSort } from "@/lib/catalog-search";

// Solo los campos que usa la interfaz (no se expone `createdAt`).
const productColumns = {
  id: products.id,
  title: products.title,
  description: products.description,
  priceCents: products.priceCents,
  stock: products.stock,
  imageUrl: products.imageUrl,
  category: products.category,
};

export type ProductView = {
  id: string;
  title: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  category: CategorySlug;
};

export type GetProductsOptions = {
  category?: CategorySlug;
  /** Texto a buscar (sin distinguir mayúsculas) en el título y la descripción. */
  query?: string;
  /** Por defecto `name`. Los empates de precio se desempatan por título. */
  sort?: CatalogSort;
};

/**
 * Condición que toda consulta **de la tienda** debe incluir: un producto oculto (`published = false`)
 * no se lista, no se encuentra por id y no aparece en el sitemap. El panel de administración usa
 * `getAdminProducts` (`src/lib/admin-products.ts`), que sí los devuelve.
 */
const isPublished = eq(products.published, true);

const ORDER_BY = {
  name: [asc(products.title)],
  "price-asc": [asc(products.priceCents), asc(products.title)],
  "price-desc": [desc(products.priceCents), asc(products.title)],
} satisfies Record<CatalogSort, SQL[]>;

/** Lista los productos; se puede filtrar por categoría y por texto, y ordenar por nombre o precio. */
export async function getProducts(options: GetProductsOptions = {}): Promise<ProductView[]> {
  const { category, query, sort = DEFAULT_SORT } = options;
  const pattern = query === undefined ? undefined : toContainsPattern(query);

  const conditions: SQL[] = [isPublished];
  if (category) conditions.push(eq(products.category, category));
  if (pattern) {
    const match = or(ilike(products.title, pattern), ilike(products.description, pattern));
    if (match) conditions.push(match);
  }

  return db
    .select(productColumns)
    .from(products)
    .where(and(...conditions))
    .orderBy(...ORDER_BY[sort]);
}

/** Cuántos productos destacados muestra la home. */
export const FEATURED_PRODUCTS_LIMIT = 4;

/**
 * Productos destacados de la home. El criterio es simple y explícito: **los más recientes con
 * stock** (`created_at` descendente; los empates, por título para que el orden sea estable).
 * No hay un campo de "oferta" ni de "popularidad": no se inventa ninguno.
 */
export async function getFeaturedProducts(
  limit: number = FEATURED_PRODUCTS_LIMIT,
): Promise<ProductView[]> {
  return db
    .select(productColumns)
    .from(products)
    .where(and(isPublished, gt(products.stock, 0)))
    .orderBy(desc(products.createdAt), asc(products.title))
    .limit(limit);
}

/** Cuántos productos muestra "También te puede interesar" en el detalle. */
export const RELATED_PRODUCTS_LIMIT = 4;

/**
 * Productos de la misma categoría que el actual, sin incluirlo: los más recientes primero (los
 * empates, por título para que el orden sea estable). Con `limit` se acota la cantidad.
 */
export async function getRelatedProducts(
  product: Pick<ProductView, "id" | "category">,
  limit: number = RELATED_PRODUCTS_LIMIT,
): Promise<ProductView[]> {
  return db
    .select(productColumns)
    .from(products)
    .where(and(isPublished, eq(products.category, product.category), ne(products.id, product.id)))
    .orderBy(desc(products.createdAt), asc(products.title))
    .limit(limit);
}

/** Devuelve el producto con ese id, o `null` si no existe o está oculto. */
export async function getProductById(id: string): Promise<ProductView | null> {
  const [product] = await db
    .select(productColumns)
    .from(products)
    .where(and(isPublished, eq(products.id, id)))
    .limit(1);
  return product ?? null;
}

/** Los productos publicados entre esos ids, en una sola consulta. Los que faltan no vienen. */
export async function getPublishedProductsByIds(ids: readonly string[]): Promise<ProductView[]> {
  if (ids.length === 0) return [];
  return db
    .select(productColumns)
    .from(products)
    .where(and(isPublished, inArray(products.id, [...ids])));
}
