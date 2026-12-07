import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import type { ProductView } from "@/lib/products";
import { getStockStatus } from "@/lib/stock";
import styles from "./ProductCard.module.css";
import ProductImage from "./ProductImage";
import QuickAddButton from "./QuickAddButton";

/**
 * Tarjeta de producto del catálogo. Todo el recuadro es un enlace al detalle (el del título se
 * estira con `::after`) y el botón "Agregar" queda por encima para poder usarse sin entrar al detalle.
 */
export default function ProductCard({ product }: { product: ProductView }) {
  const status = getStockStatus(product.stock);

  return (
    <Card as="article" interactive padding="none" className={styles.card} data-stock={status}>
      <div className={styles.media}>
        <ProductImage
          className={styles.image}
          src={product.imageUrl}
          alt={product.title}
          width={288}
          height={216}
          sizes="(min-width: 1400px) 20vw, (min-width: 992px) 30vw, (min-width: 576px) 45vw, 90vw"
        />
        {status === "low" && (
          <Badge variant="accent" className={styles.badge}>
            Últimas unidades
          </Badge>
        )}
        {status === "out" && (
          <Badge variant="error" className={styles.badge}>
            Sin stock
          </Badge>
        )}
      </div>
      <div className={styles.body}>
        {/* h3: va después del h2 de la sección (en la home) sin saltear niveles. */}
        <h3 className={styles.title}>
          <Link href={`/item/${product.id}`} className={styles.link}>
            {product.title}
          </Link>
        </h3>
        <p className={styles.price}>{formatPrice(product.priceCents)}</p>
        <QuickAddButton product={product} className={styles.add} />
      </div>
    </Card>
  );
}
