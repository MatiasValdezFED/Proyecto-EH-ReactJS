import { Reveal } from "@/components/motion";
import ProductGrid from "@/components/products/ProductGrid";
import type { ProductView } from "@/lib/products";
import styles from "./FeaturedProducts.module.css";

/** Los productos destacados en una grilla pensada para 4 (2 × 2 en tablet, 4 en escritorio). */
export default function FeaturedProducts({ products }: { products: ProductView[] }) {
  return (
    <Reveal className={styles.featured}>
      <ProductGrid products={products} />
    </Reveal>
  );
}
