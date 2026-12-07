import { Skeleton } from "@/components/ui";
import chipStyles from "./CategoryChips.module.css";
import toolbarStyles from "./CatalogToolbar.module.css";
import resultStyles from "./CatalogResults.module.css";
import styles from "./CatalogSkeleton.module.css";
import ProductCardSkeleton from "./ProductCardSkeleton";

const CARDS = 8;
const CHIPS = 8;

/**
 * Esqueleto de la home y de las categorías: replica la grilla del catálogo (mismas clases y medidas)
 * para que, al llegar el contenido, no se mueva nada (CLS). `hero` imita la portada de la home;
 * `banner`, el banner y el título de una categoría.
 */
export default function CatalogSkeleton({ top }: { top: "hero" | "banner" }) {
  return (
    <main className={styles.root} aria-busy="true">
      <p role="status" className="visually-hidden">
        Cargando productos…
      </p>
      <div className={top === "hero" ? styles.hero : styles.banner} aria-hidden="true" />
      {top === "banner" && (
        <Skeleton shape="text" className={styles.categoryTitle} height="2rem" width="12rem" />
      )}
      <div className={chipStyles.nav} aria-hidden="true">
        <div className={chipStyles.list}>
          {Array.from({ length: CHIPS }, (_, index) => (
            <Skeleton
              key={index}
              shape="rect"
              width="5.5rem"
              height="2.75rem"
              className={styles.chip}
            />
          ))}
        </div>
      </div>
      <div className={toolbarStyles.toolbar} aria-hidden="true">
        <Skeleton shape="rect" width="min(26rem, 100%)" height="4.1rem" />
        <Skeleton shape="rect" width="12rem" height="4.1rem" />
      </div>
      <p className={resultStyles.summary} aria-hidden="true">
        <Skeleton shape="text" width="6rem" />
      </p>
      <div className="productos__grid" aria-hidden="true">
        {Array.from({ length: CARDS }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </main>
  );
}
