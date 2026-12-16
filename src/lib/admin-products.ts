import "server-only";
import { and, asc, count, desc, eq, ilike, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import {
  ADMIN_PRODUCTS_PAGE_SIZE,
  type AdminProductFilters,
  type AdminProductSort,
} from "@/lib/admin-product-filters";
import { summarizeProducts, type AdminSummary } from "@/lib/admin-summary";
import { toContainsPattern } from "@/lib/catalog-search";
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
 * Un producto por su `id` para precargar la edición (EH-73), publicado u oculto, o `null` si no
 * existe. Como el resto de las consultas del panel, **verifica ella misma la sesión** de
 * administradora antes de consultar la base.
 */
export async function getAdminProductById(id: string): Promise<AdminProductView | null> {
  await requireAdmin();
  const [row] = await db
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
    .where(eq(products.id, id))
    .limit(1);
  return row ?? null;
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

/** Fila de la lista del panel: el producto sin la descripción (que puede ser larga y no se muestra). */
export type AdminProductRow = Omit<AdminProductView, "description">;

export type AdminProductsPage = {
  items: AdminProductRow[];
  /** Cuántos productos cumplen los filtros, en todas las páginas. */
  total: number;
  /** Página devuelta: la pedida, recortada al rango válido. */
  page: number;
  pageCount: number;
};

/** Orden de cada opción; el `id` al final desempata y hace estable la paginación. */
const ORDER_BY = {
  recent: [desc(products.createdAt), asc(products.title), asc(products.id)],
  name: [asc(products.title), asc(products.id)],
  "stock-asc": [asc(products.stock), asc(products.title), asc(products.id)],
} satisfies Record<AdminProductSort, SQL[]>;

/**
 * Una página de la lista de productos del panel, con búsqueda por nombre, filtro por categoría y por
 * estado, y orden. Devuelve también el total para la paginación. Si la página pedida se pasa del
 * final devuelve la última (una URL vieja no muestra una lista vacía).
 *
 * Como `getAdminProducts`, **verifica ella misma la sesión** de administradora antes de consultar la
 * base. Los filtros llegan ya validados con Zod (`parseAdminProductFilters`).
 */
export async function getAdminProductsPage(
  filters: AdminProductFilters,
): Promise<AdminProductsPage> {
  await requireAdmin();

  const conditions: SQL[] = [];
  const pattern = filters.query === undefined ? undefined : toContainsPattern(filters.query);
  if (pattern) conditions.push(ilike(products.title, pattern));
  if (filters.category) conditions.push(eq(products.category, filters.category));
  if (filters.status) conditions.push(eq(products.published, filters.status === "published"));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ total }] = await db.select({ total: count() }).from(products).where(where);
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PRODUCTS_PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page), pageCount);
  if (total === 0) return { items: [], total, page, pageCount };

  const items = await db
    .select({
      id: products.id,
      title: products.title,
      priceCents: products.priceCents,
      stock: products.stock,
      imageUrl: products.imageUrl,
      category: products.category,
      published: products.published,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .where(where)
    .orderBy(...ORDER_BY[filters.sort])
    .limit(ADMIN_PRODUCTS_PAGE_SIZE)
    .offset((page - 1) * ADMIN_PRODUCTS_PAGE_SIZE);
  return { items, total, page, pageCount };
}
