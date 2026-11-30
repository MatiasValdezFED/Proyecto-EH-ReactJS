import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import type { CategorySlug } from "@/lib/categories";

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

/** Lista los productos ordenados por título; si se pasa `category`, solo los de esa categoría. */
export async function getProducts(options?: {
  category?: CategorySlug;
}): Promise<ProductView[]> {
  const query = db.select(productColumns).from(products);
  const filtered = options?.category
    ? query.where(eq(products.category, options.category))
    : query;
  return filtered.orderBy(asc(products.title));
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
