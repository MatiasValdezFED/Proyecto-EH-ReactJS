import "server-only";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { summarizeProducts, type AdminSummary } from "@/lib/admin-summary";
import type { CategorySlug } from "@/lib/categories";
import { requireAdmin } from "@/lib/session";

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
 * Es exclusiva del panel: no filtra por `published`, así que **verifica ella misma que la sesión sea
 * de administradora** (`requireAdmin()`, EH-67): el layout del panel no alcanza, porque no se vuelve
 * a ejecutar en cada navegación ni protege las Server Actions. La tienda usa `src/lib/products.ts`.
 */
export async function getAdminProducts(): Promise<AdminProductView[]> {
  await requireAdmin();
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

/**
 * Contadores del inicio del panel (total, publicados, ocultos, agotados y con stock bajo). Trae solo
 * `published` y `stock` de cada producto. Como `getAdminProducts`, **verifica ella misma la sesión**
 * de administradora antes de consultar la base.
 */
export async function getAdminSummary(): Promise<AdminSummary> {
  await requireAdmin();
  const rows = await db
    .select({ published: products.published, stock: products.stock })
    .from(products);
  return summarizeProducts(rows);
}
