import Link from "next/link";
import { buildAdminProductsHref, type AdminProductFilters } from "@/lib/admin-product-filters";
import styles from "./AdminPagination.module.css";

/**
 * Anterior / Siguiente con "Página 2 de 5". Conserva los filtros en cada enlace. No dibuja nada si
 * hay una sola página. Un extremo sin destino se muestra apagado (no es un enlace).
 */
export default function AdminPagination({
  filters,
  page,
  pageCount,
}: {
  filters: Omit<AdminProductFilters, "page">;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;

  const hrefFor = (target: number) => buildAdminProductsHref({ ...filters, page: target });

  return (
    <nav aria-label="Paginación" className={styles.nav}>
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={styles.link}>
          ← Anterior
        </Link>
      ) : (
        <span className={styles.off} aria-disabled="true">
          ← Anterior
        </span>
      )}
      <p className={styles.status}>
        Página {page} de {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} rel="next" className={styles.link}>
          Siguiente →
        </Link>
      ) : (
        <span className={styles.off} aria-disabled="true">
          Siguiente →
        </span>
      )}
    </nav>
  );
}
