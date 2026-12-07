import Image from "next/image";
import Link from "next/link";
import { Stagger } from "@/components/motion";
import { Card, Container } from "@/components/ui";
import { CATEGORIES } from "@/lib/categories";
import styles from "./CategoryGrid.module.css";

/**
 * Tarjetas de las categorías (salen de `CATEGORIES`). Cada una muestra la ilustración
 * `public/images/products/<slug>.svg` y es un solo enlace: el nombre lleva el enlace y se estira
 * sobre toda la tarjeta. Sin prefetch automático: las 7 consultas de las categorías competían con el
 * LCP de la home; al pasar el mouse o tocar igual se precarga.
 */
export default function CategoryGrid() {
  return (
    <Container>
      <Stagger as="ul" itemAs="li" className={styles.grid}>
        {CATEGORIES.map(({ slug, label }) => (
          <Card key={slug} tone="tint" padding="none" interactive className={styles.card}>
            <div className={styles.picture}>
              <Image
                className={styles.image}
                src={`/images/products/${slug}.svg`}
                alt=""
                width={160}
                height={160}
              />
            </div>
            <Link href={`/category/${slug}`} className={styles.link} prefetch={false}>
              {label}
            </Link>
          </Card>
        ))}
      </Stagger>
    </Container>
  );
}
