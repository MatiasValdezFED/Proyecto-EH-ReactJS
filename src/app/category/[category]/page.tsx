import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CatalogResults from "@/components/products/CatalogResults";
import CatalogToolbar from "@/components/products/CatalogToolbar";
import CategoryChips from "@/components/products/CategoryChips";
import CategoryBanner from "@/components/products/CategoryBanner";
import { buildCatalogHref } from "@/lib/catalog-search";
import { CATEGORIES, isCategorySlug } from "@/lib/categories";
import { getProducts } from "@/lib/products";
import { buildOpenGraph } from "@/lib/seo";
import { parseCatalogSearchParams } from "@/lib/validation/catalog";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const label = CATEGORIES.find((c) => c.slug === category)?.label;
  // Una categoría inexistente la resuelve la página con `notFound()`.
  if (!label) return {};

  const description = `${label} en Entre Hilos Mercería. Mirá los productos y armá tu pedido online.`;
  return {
    title: label,
    description,
    openGraph: buildOpenGraph({ title: label, description }),
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category } = await params;
  if (!isCategorySlug(category)) notFound();

  const { query, sort } = parseCatalogSearchParams(await searchParams);
  const label = CATEGORIES.find((c) => c.slug === category)?.label ?? category;
  const products = await getProducts({ category, query, sort });

  return (
    <main>
      <CategoryBanner greeting="Bienvenidos a Entre Hilos!" />
      <h1 className="categoryTitle">{label}</h1>
      <CategoryChips active={category} query={query} sort={sort} />
      <CatalogToolbar query={query} sort={sort} />
      {/* Las tarjetas son h3: este h2 evita saltar de nivel desde el h1 de la categoría. */}
      <h2 className="visually-hidden">Productos</h2>
      <CatalogResults
        products={products}
        query={query}
        clearHref={buildCatalogHref(`/category/${category}`, { sort })}
        emptyMessage="Todavía no hay productos en esta categoría."
        showCatalogLink
      />
    </main>
  );
}
