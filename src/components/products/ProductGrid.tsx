import type { ProductView } from "@/lib/products";
import ProductCard from "./ProductCard";

export default function ProductGrid({ products }: { products: ProductView[] }) {
  return (
    <div className="productos__grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
