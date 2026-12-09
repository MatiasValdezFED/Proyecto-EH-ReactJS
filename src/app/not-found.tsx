import type { Metadata } from "next";
import Link from "next/link";
import { Button, Container } from "@/components/ui";
import { CATEGORIES } from "@/lib/categories";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

/**
 * 404 del sitio: una ruta que no existe. El layout (NavBar y footer) se mantiene. La ilustración
 * (un hilo que se enreda y una aguja) es decorativa y se dibuja con CSS; con movimiento reducido
 * queda quieta y completa.
 */
export default function NotFound() {
  return (
    <main className={styles.page}>
      <Container size="narrow" className={styles.content}>
        <svg
          className={styles.illustration}
          viewBox="0 0 320 160"
          aria-hidden="true"
          focusable="false"
        >
          <circle className={styles.ball} cx="64" cy="92" r="44" />
          <path
            className={styles.ballLine}
            d="M26 76c26 10 54 8 80-6M22 98c28 12 62 10 88-6M34 124c24 4 46 0 64-12"
          />
          <path
            className={styles.thread}
            d="M104 110C150 150 160 52 196 86s52 36 62-4-34-42-30-8 44 28 56-6"
          />
          <g className={styles.needle}>
            <path d="M262 30L306 128" />
            <ellipse cx="260" cy="26" rx="4" ry="10" transform="rotate(-24 260 26)" />
          </g>
        </svg>

        <p className={styles.code}>404</p>
        <h1 className={styles.title}>No encontramos esta página</h1>
        <p className={styles.text}>
          Puede que el enlace esté mal escrito o que la página ya no exista.
        </p>
        <Button href="/" size="lg">
          Volver al inicio
        </Button>

        <nav aria-label="Categorías" className={styles.categories}>
          <p className={styles.categoriesTitle}>O mirá nuestras categorías:</p>
          <ul className={styles.categoryList}>
            {CATEGORIES.map(({ slug, label }) => (
              <li key={slug}>
                <Link href={`/category/${slug}`} className={styles.categoryLink}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </main>
  );
}
