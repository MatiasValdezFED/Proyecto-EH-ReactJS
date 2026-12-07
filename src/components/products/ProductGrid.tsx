import { Stagger } from "@/components/motion";
import type { ProductView } from "@/lib/products";
import ProductCard from "./ProductCard";

/**
 * Grilla de tarjetas. Entran de a una (`Stagger`) la primera vez que se ven; al cambiar el orden o
 * la búsqueda la grilla sigue montada, así que no vuelve a animarse.
 */
export default function ProductGrid({ products }: { products: ProductView[] }) {
  return (
    <Stagger as="ul" itemAs="li" className="productos__grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </Stagger>
  );
}
