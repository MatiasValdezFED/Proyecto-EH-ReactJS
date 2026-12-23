import type { Metadata } from "next";
import AdminProductFilters from "@/components/admin/products/AdminProductFilters";
import AdminPagination from "@/components/admin/products/AdminPagination";
import AdminProductList from "@/components/admin/products/AdminProductList";
import ProductFlashToast from "@/components/admin/products/ProductFlashToast";
import EmptyState from "@/components/admin/EmptyState";
import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/ui";
import {
  ADMIN_NEW_PRODUCT_PATH,
  PRODUCT_CREATED_PARAM,
  PRODUCT_DELETED_PARAM,
  PRODUCT_UPDATED_PARAM,
} from "@/lib/admin-paths";
import {
  buildAdminProductsHref,
  hasActiveFilters,
  parseAdminProductFilters,
} from "@/lib/admin-product-filters";
import { getAdminProductsPage } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/session";
import styles from "./page.module.css";

// Sin `metadata` estática: Next la resuelve aunque el layout responda 404 y el título delataría el
// panel a un cliente logueado (ver "Panel de administración" en CLAUDE.md).
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: "Mis productos" };
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Cada página del panel verifica la sesión por su cuenta: el layout no alcanza.
  await requireAdmin();
  const params = await searchParams;
  const filters = parseAdminProductFilters(params);
  // Aviso tras cargar, editar o eliminar un producto (las acciones redirigen con un parámetro).
  const flash =
    params[PRODUCT_CREATED_PARAM] === "1"
      ? "Producto cargado"
      : params[PRODUCT_UPDATED_PARAM] === "1"
        ? "Cambios guardados"
        : params[PRODUCT_DELETED_PARAM] === "1"
          ? "Producto eliminado"
          : null;
  const { items, total, page, pageCount } = await getAdminProductsPage(filters);
  const filtered = hasActiveFilters(filters);

  // Sin ningún producto cargado no hay nada que buscar: se explica y se invita a cargar el primero.
  if (total === 0 && !filtered) {
    return (
      <>
        <ProductFlashToast message={flash} />
        <PageHeader title="Mis productos" text="Todo lo que cargaste, publicado u oculto." />
        <EmptyState
          title="Todavía no cargaste productos"
          text="Cuando cargues el primero, lo vas a ver acá con su stock y su estado."
        >
          <Button href={ADMIN_NEW_PRODUCT_PATH}>Cargar el primer producto</Button>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <ProductFlashToast message={flash} />
      <PageHeader
        title="Mis productos"
        text="Todo lo que cargaste, publicado u oculto."
        actions={<Button href={ADMIN_NEW_PRODUCT_PATH}>Cargar producto</Button>}
      />
      <AdminProductFilters
        query={filters.query}
        category={filters.category}
        status={filters.status}
        sort={filters.sort}
      />

      {total === 0 ? (
        <EmptyState
          title="No encontramos productos con esos filtros"
          text="Probá con otra palabra o sacá algún filtro."
        >
          <Button href={buildAdminProductsHref({ sort: filters.sort })}>
            Ver todos los productos
          </Button>
        </EmptyState>
      ) : (
        <>
          {/* Región en vivo: al buscar o filtrar, los lectores de pantalla oyen cuántos quedaron. */}
          <p className={styles.summary} aria-live="polite">
            {total} {total === 1 ? "producto" : "productos"}
            {pageCount > 1 && ` · Página ${page} de ${pageCount}`}
          </p>
          <AdminProductList products={items} />
          <AdminPagination filters={filters} page={page} pageCount={pageCount} />
        </>
      )}
    </>
  );
}
