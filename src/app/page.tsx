import CatalogResults from "@/components/products/CatalogResults";
import CatalogToolbar from "@/components/products/CatalogToolbar";
import Hero from "@/components/products/Hero";
import { buildCatalogHref } from "@/lib/catalog-search";
import { getProducts } from "@/lib/products";
import { parseCatalogSearchParams } from "@/lib/validation/catalog";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { query, sort } = parseCatalogSearchParams(await searchParams);
  const products = await getProducts({ query, sort });

  return (
    <main>
      <Hero greeting="Bienvenidos a Entre Hilos!" />
      <CatalogToolbar query={query} sort={sort} />
      <CatalogResults
        products={products}
        query={query}
        clearHref={buildCatalogHref("/", { sort })}
        emptyMessage="Todavía no hay productos."
      />
    </main>
  );
}
