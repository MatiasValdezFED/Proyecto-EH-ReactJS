import AddToCart from "@/components/products/AddToCart";
import { Container } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import type { ProductView } from "@/lib/products";
import styles from "./ProductDetail.module.css";
import ProductBreadcrumbs from "./ProductBreadcrumbs";
import ProductGallery from "./ProductGallery";
import RelatedProducts from "./RelatedProducts";
import StockIndicator from "./StockIndicator";

/**
 * Detalle de producto: migas, imagen grande con zoom, bloque de compra (que acompaña al hacer scroll
 * en escritorio) y productos relacionados. En mobile la compra suma una barra fija inferior.
 */
export default function ProductDetail({
  product,
  related,
}: {
  product: ProductView;
  related: ProductView[];
}) {
  return (
    <main className={styles.page}>
      <Container>
        <ProductBreadcrumbs category={product.category} title={product.title} />
        <div className={styles.layout}>
          <ProductGallery src={product.imageUrl} alt={product.title} />
          <div className={styles.buy}>
            <h1 className={styles.title}>{product.title}</h1>
            <p className={styles.price}>{formatPrice(product.priceCents)}</p>
            <StockIndicator stock={product.stock} />
            <p className={styles.description}>{product.description}</p>
            <AddToCart product={product} />
          </div>
        </div>
        <RelatedProducts products={related} />
      </Container>
    </main>
  );
}
