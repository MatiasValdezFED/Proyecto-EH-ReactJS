import { useId } from "react";
import type { ProductView } from "@/lib/products";
import ProductGrid from "./ProductGrid";
import styles from "./RelatedProducts.module.css";

/** "También te puede interesar": otros productos de la misma categoría, para seguir explorando. */
export default function RelatedProducts({ products }: { products: ProductView[] }) {
  const headingId = useId();
  if (products.length === 0) return null;

  return (
    <section className={styles.related} aria-labelledby={headingId}>
      <h2 id={headingId} className={styles.title}>
        También te puede interesar
      </h2>
      <ProductGrid products={products} />
    </section>
  );
}
