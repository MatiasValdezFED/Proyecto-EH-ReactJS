import CategoryGrid from "@/components/home/CategoryGrid";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import Hero from "@/components/home/Hero";
import HomeSection from "@/components/home/HomeSection";
import HowToBuy from "@/components/home/HowToBuy";
import CatalogResults from "@/components/products/CatalogResults";
import CategoryChips from "@/components/products/CategoryChips";
import CatalogToolbar from "@/components/products/CatalogToolbar";
import { buildCatalogHref } from "@/lib/catalog-search";
import { getFeaturedProducts, getProducts } from "@/lib/products";
import { parseCatalogSearchParams } from "@/lib/validation/catalog";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

/** Ancla del catálogo completo: la usa el botón del héroe. */
const CATALOG_ID = "catalogo";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { query, sort } = parseCatalogSearchParams(await searchParams);
  // Con una búsqueda activa se va directo a los resultados: ni héroe ni secciones de presentación.
  const searching = query !== undefined;
  const [products, featured] = await Promise.all([
    getProducts({ query, sort }),
    searching ? Promise.resolve([]) : getFeaturedProducts(),
  ]);

  return (
    <main>
      {!searching && (
        <>
          <Hero
            title="Todo para tus labores"
            subtitle="Hilos, lanas y más, a un pedido de distancia."
            cta={{ href: `#${CATALOG_ID}`, label: "Ver catálogo" }}
          />
          <HomeSection title="Comprá por categoría">
            <CategoryGrid />
          </HomeSection>
          {featured.length > 0 && (
            <HomeSection
              title="Productos destacados"
              description="Lo más reciente del catálogo, con stock disponible."
            >
              <FeaturedProducts products={featured} />
            </HomeSection>
          )}
          <HomeSection title="Cómo comprar" tone="tint">
            <HowToBuy />
          </HomeSection>
        </>
      )}
      <HomeSection id={CATALOG_ID} title="Todos los productos">
        <CategoryChips query={query} sort={sort} />
        <CatalogToolbar query={query} sort={sort} />
        <CatalogResults
          products={products}
          query={query}
          clearHref={buildCatalogHref("/", { sort })}
          emptyMessage="Todavía no hay productos."
        />
      </HomeSection>
    </main>
  );
}
