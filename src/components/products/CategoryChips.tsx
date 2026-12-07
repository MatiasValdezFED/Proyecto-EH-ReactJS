import Link from "next/link";
import { buildCatalogHref, type CatalogSort } from "@/lib/catalog-search";
import { CATEGORIES, type CategorySlug } from "@/lib/categories";
import styles from "./CategoryChips.module.css";

/**
 * Chips para saltar entre "Todas" y cada categoría. Son enlaces (funcionan sin JavaScript) y
 * conservan la búsqueda y el orden de la URL. En mobile la fila se desplaza en horizontal.
 */
export default function CategoryChips({
  active,
  query,
  sort,
}: {
  /** Categoría vigente; sin ella queda marcada "Todas". */
  active?: CategorySlug;
  query?: string;
  sort?: CatalogSort;
}) {
  const items = [
    { key: "all", label: "Todas", href: buildCatalogHref("/", { query, sort }), current: !active },
    ...CATEGORIES.map(({ slug, label }) => ({
      key: slug,
      label,
      href: buildCatalogHref(`/category/${slug}`, { query, sort }),
      current: slug === active,
    })),
  ];

  return (
    <nav aria-label="Categorías" className={styles.nav}>
      <ul className={styles.list}>
        {items.map(({ key, label, href, current }) => (
          <li key={key}>
            <Link
              href={href}
              prefetch={false}
              className={styles.chip}
              aria-current={current ? "page" : undefined}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
