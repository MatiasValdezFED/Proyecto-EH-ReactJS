import { Card, Skeleton } from "@/components/ui";
import styles from "./ProductCard.module.css";

/** Esqueleto de `ProductCard`: usa las mismas clases, así que mide lo mismo (sin CLS al cargar). */
export default function ProductCardSkeleton() {
  return (
    <Card as="article" padding="none" className={styles.card} aria-hidden="true">
      <div className={styles.media}>
        <Skeleton shape="rect" height="100%" style={{ borderRadius: 0 }} />
      </div>
      <div className={styles.body}>
        <div className={styles.skeletonTitle}>
          <Skeleton shape="text" width="90%" />
          <Skeleton shape="text" width="60%" />
        </div>
        <Skeleton shape="text" width="40%" height="calc(var(--text-xl) * var(--leading-tight))" />
        <Skeleton shape="rect" height="2.25rem" style={{ marginTop: "auto" }} />
      </div>
    </Card>
  );
}
