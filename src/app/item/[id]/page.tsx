import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache } from "react";
import AddToCart from "@/components/products/AddToCart";
import { formatPrice } from "@/lib/format";
import { getProductById } from "@/lib/products";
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

  return (
    <main className="detailBack">
      <div className="card detail">
        <Image
          className="cardImgDetail"
          src={product.imageUrl}
          alt={product.title}
          width={450}
          height={370}
          sizes="(max-width: 768px) 100vw, 450px"
          priority
        />
        <div className="bodyDetail">
          <div className="card-body">
            <h1 className="card-title detailTitle">{product.title}</h1>
          </div>
          <ul className="list-group list-group-flush">
            <li className="list-group-item">{product.description}</li>
            <li className="list-group-item">Stock: {product.stock}</li>
            <li className="list-group-item">{formatPrice(product.priceCents)}</li>
          </ul>
          <div className="card-body">
            <AddToCart product={product} />
          </div>
        </div>
      </div>
    </main>
  );
}
