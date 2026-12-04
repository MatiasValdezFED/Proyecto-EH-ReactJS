import "server-only";
import { and, asc, desc, eq, ilike, or, type SQL } from "drizzle-orm";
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

const ORDER_BY = {
  name: [asc(products.title)],
  "price-asc": [asc(products.priceCents), asc(products.title)],
  "price-desc": [desc(products.priceCents), asc(products.title)],
} satisfies Record<CatalogSort, SQL[]>;

/** Lista los productos; se puede filtrar por categoría y por texto, y ordenar por nombre o precio. */
export async function getProducts(options: GetProductsOptions = {}): Promise<ProductView[]> {
  const { category, query, sort = DEFAULT_SORT } = options;
  const pattern = query === undefined ? undefined : toContainsPattern(query);

  const conditions: SQL[] = [];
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

/** Devuelve el producto con ese id, o `null` si no existe. */
export async function getProductById(id: string): Promise<ProductView | null> {
  const [product] = await db
    .select(productColumns)
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  return product ?? null;
}
