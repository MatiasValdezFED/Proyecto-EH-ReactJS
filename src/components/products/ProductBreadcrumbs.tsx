import Link from "next/link";
import { CATEGORIES, type CategorySlug } from "@/lib/categories";
import styles from "./ProductBreadcrumbs.module.css";

/** Migas de pan del detalle: Inicio › Categoría › Producto (la última es la página actual). */
export default function ProductBreadcrumbs({
  category,
  title,
}: {
  category: CategorySlug;
  title: string;
}) {
  const categoryLabel = CATEGORIES.find(({ slug }) => slug === category)?.label ?? category;

  return (
    <nav aria-label="Migas de pan" className={styles.nav}>
      <ol className={styles.list}>
        <li>
          <Link href="/" prefetch={false} className={styles.link}>
            Inicio
          </Link>
        </li>
        <li>
          <Link href={`/category/${category}`} prefetch={false} className={styles.link}>
            {categoryLabel}
          </Link>
        </li>
        <li aria-current="page" className={styles.current}>
          {title}
        </li>
      </ol>
    </nav>
  );
}
