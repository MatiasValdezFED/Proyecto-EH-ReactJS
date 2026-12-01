import EmptyState from "@/components/products/EmptyState";
import Hero from "@/components/products/Hero";
import ProductGrid from "@/components/products/ProductGrid";
import { getProducts } from "@/lib/products";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await getProducts();

  return (
    <main>
      <Hero greeting="Bienvenidos a Entre Hilos!" />
      {products.length === 0 ? (
        <EmptyState message="Todavía no hay productos." />
      ) : (
        <ProductGrid products={products} />
      )}
    </main>
  );
}
