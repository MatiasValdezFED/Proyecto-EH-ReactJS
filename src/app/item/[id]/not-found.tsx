import EmptyState from "@/components/products/EmptyState";

export default function ItemNotFound() {
  return (
    <main>
      <EmptyState message="Este producto no existe o ya no está disponible." showCatalogLink />
    </main>
  );
}
