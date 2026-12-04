import Link from "next/link";
import { formatPrice } from "@/lib/format";
import type { ProductView } from "@/lib/products";
import ProductImage from "./ProductImage";

export default function ProductCard({ product }: { product: ProductView }) {
  return (
    <div className="card productCard">
      <div className="card-body">
        <ProductImage
          className="cardImg"
          src={product.imageUrl}
          alt={product.title}
          width={288}
          height={300}
          sizes="288px"
        />
        <h5 className="card-title">{product.title}</h5>
        <p className="card-text">{formatPrice(product.priceCents)}</p>
        <Link href={`/item/${product.id}`} className="btn btn-primary">
          Ver detalle
        </Link>
      </div>
    </div>
  );
}
