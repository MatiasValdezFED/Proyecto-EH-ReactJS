import type { ProductView } from "@/lib/products";
import EmptyState from "./EmptyState";
import ProductGrid from "./ProductGrid";

/**
 * Resultado del catálogo: la grilla (con el conteo si hay una búsqueda) o el estado vacío.
 * Si la búsqueda no encontró nada, ofrece limpiarla en `clearHref` (conserva el orden elegido).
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
        action={{ href: clearHref, label: "Limpiar la búsqueda" }}
      />
    ) : (
      <EmptyState message={emptyMessage} showCatalogLink={showCatalogLink} />
    );
  }

  return (
    <>
      {query && (
        <p className="catalogSummary">
          {products.length} {products.length === 1 ? "resultado" : "resultados"} para «{query}»
        </p>
      )}
      <ProductGrid products={products} />
    </>
  );
}
