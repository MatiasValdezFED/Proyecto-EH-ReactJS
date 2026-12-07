import type { ProductView } from "@/lib/products";
import styles from "./CatalogResults.module.css";
import EmptyState from "./EmptyState";
import ProductGrid from "./ProductGrid";

/**
 * Resultado del catálogo: el contador ("12 productos", o "3 resultados para «lana»" si hay una
 * búsqueda) y la grilla, o el estado vacío. Si la búsqueda no encontró nada, ofrece limpiarla en
 * `clearHref` (conserva el orden elegido).
 */
export default function CatalogResults({
  products,
  query,
  clearHref,
  emptyMessage,
  showCatalogLink = false,
}: {
  products: ProductView[];
  query?: string;
  clearHref: string;
  /** Mensaje cuando no hay productos y tampoco hay búsqueda. */
  emptyMessage: string;
  showCatalogLink?: boolean;
}) {
  if (products.length === 0) {
    return query ? (
      <EmptyState
        message={`No encontramos productos para «${query}»`}
        hint="Probá con otra palabra o revisá la ortografía."
        action={{ href: clearHref, label: "Limpiar la búsqueda" }}
      />
    ) : (
      <EmptyState message={emptyMessage} showCatalogLink={showCatalogLink} />
    );
  }

  const count = products.length;
  const summary = query
    ? `${count} ${count === 1 ? "resultado" : "resultados"} para «${query}»`
    : `${count} ${count === 1 ? "producto" : "productos"}`;

  return (
    <>
      {/* Región en vivo: al buscar o filtrar, los lectores de pantalla oyen cuántos quedaron. */}
      <p className={styles.summary} aria-live="polite">
        {summary}
      </p>
      <ProductGrid products={products} />
    </>
  );
}
