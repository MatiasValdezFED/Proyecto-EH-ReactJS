import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import ProductDetail from "@/components/products/ProductDetail";
import { getProductById, getRelatedProducts } from "@/lib/products";
import { buildOpenGraph, ogImageFor, truncateDescription } from "@/lib/seo";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

// La página y `generateMetadata` piden el mismo producto: se consulta una sola vez por request.
const loadProduct = cache(getProductById);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) return { title: "Producto no encontrado" };

  const description = truncateDescription(product.description);
  return {
    title: product.title,
    description,
    openGraph: buildOpenGraph({
      title: product.title,
      description,
      images: [ogImageFor(product.imageUrl)],
    }),
  };
}

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await loadProduct(id);
  // Un producto inexistente responde 200 con `noindex` y no 404: la respuesta ya empezó a
  // transmitirse (loading.tsx) y saber si existe requiere la base, que el proxy no debe consultar.
  // Ver `src/lib/route-guards.ts`.
  if (!product) notFound();

  const related = await getRelatedProducts(product);

  return <ProductDetail product={product} related={related} />;
}
