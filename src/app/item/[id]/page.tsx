import Image from "next/image";
import { notFound } from "next/navigation";
import AddToCart from "@/components/products/AddToCart";
import { formatPrice } from "@/lib/format";
import { getProductById } from "@/lib/products";

// Consulta la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getProductById(id);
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
