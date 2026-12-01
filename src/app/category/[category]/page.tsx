import { notFound } from "next/navigation";
import EmptyState from "@/components/products/EmptyState";
import Hero from "@/components/products/Hero";
import ProductGrid from "@/components/products/ProductGrid";
import { CATEGORIES, isCategorySlug } from "@/lib/categories";
import { getProducts } from "@/lib/products";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!isCategorySlug(category)) notFound();

  const label = CATEGORIES.find((c) => c.slug === category)?.label ?? category;
  const products = await getProducts({ category });

  return (
    <main>
      <Hero greeting="Bienvenidos a Entre Hilos!" />
      <h1 className="categoryTitle">{label}</h1>
      {products.length === 0 ? (
        <EmptyState message="Todavía no hay productos en esta categoría." showCatalogLink />
      ) : (
        <ProductGrid products={products} />
      )}
    </main>
  );
}
