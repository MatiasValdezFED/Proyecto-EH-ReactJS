import "server-only";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import type { CategorySlug } from "@/lib/categories";

/** Producto tal como lo ve el panel de administración: incluye el estado y las fechas. */
export type AdminProductView = {
  id: string;
  title: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  category: CategorySlug;
  /** `false` = oculto: no se muestra en la tienda ni se puede comprar. */
  published: boolean;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Lista **todos** los productos, publicados y ocultos, los más recientes primero (los empates, por
 * título para que el orden sea estable).
 *
 * Es exclusiva del panel: no filtra por `published`, así que **quien la llame debe haber verificado
 * antes que la sesión es de administrador** (`requireAdmin()`). La tienda usa `src/lib/products.ts`.
 */
export async function getAdminProducts(): Promise<AdminProductView[]> {
  return db
    .select({
      id: products.id,
      title: products.title,
      description: products.description,
      priceCents: products.priceCents,
      stock: products.stock,
      imageUrl: products.imageUrl,
      category: products.category,
      published: products.published,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .orderBy(desc(products.createdAt), asc(products.title));
}
