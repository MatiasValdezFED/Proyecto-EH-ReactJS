import type { Metadata } from "next";
import Link from "next/link";
import { Reveal, Stagger } from "@/components/motion";
import StoreHours from "@/components/store/StoreHours";
import StoreStatus from "@/components/store/StoreStatus";
import { Button, Card, Container } from "@/components/ui";
import { CATEGORIES } from "@/lib/categories";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import { buildOpenGraph } from "@/lib/seo";
import { SITE_TITLE } from "@/lib/site";
import styles from "./page.module.css";

const DESCRIPTION = `Conocé ${SITE_TITLE}: nuestra historia, dónde estamos y en qué horarios te esperamos.`;

export const metadata: Metadata = {
  title: "Nosotros",
  description: DESCRIPTION,
  openGraph: buildOpenGraph({ title: "Nosotros", description: DESCRIPTION }),
};

/**
 * Nosotros: el título y la bajada se ven al cargar (no se animan, para no retrasar el contenido);
 * las secciones de abajo aparecen con `Reveal` al llegar a ellas. Dirección, horarios y mapa salen de
 * `STORE_INFO`; el indicador "Abierto ahora" y la marca de "Hoy" se calculan en el navegador.
 */
export default function NosotrosPage() {
  return (
    <main className={styles.page}>
      <Container>
        <header className={styles.intro}>
          <h1 className={styles.title}>Nosotros</h1>
          <p className={styles.lead}>
            Una mercería familiar para acompañar cada uno de tus proyectos.
          </p>
        </header>

        <Reveal as="section" className={styles.story} aria-labelledby="historia">
          <div className={styles.storyText}>
            <h2 id="historia" className={styles.heading}>
              Nuestra historia
            </h2>
            <p>
              Entre Hilos es una mercería familiar. Empezamos con un pequeño mostrador y unos pocos
              ovillos, y con los años fuimos sumando hilos, lanas, tejidos, cierres, elásticos,
              lencería y tinturas para acompañar cada proyecto, desde un arreglo hasta una prenda
              tejida a mano.
            </p>
            <p>
              Nos gusta aconsejar y ayudarte a elegir el material justo. Armá tu pedido en la tienda
              online y coordinamos la entrega por WhatsApp.
            </p>
          </div>

          <Card tone="tint" padding="lg" className={styles.categories}>
            <h3 className={styles.cardTitle}>Qué vas a encontrar</h3>
            <Stagger as="ul" itemAs="li" step={50} className={styles.categoryList}>
              {CATEGORIES.map(({ slug, label }) => (
                <Link key={slug} href={`/category/${slug}`} className={styles.categoryLink}>
                  {label}
                </Link>
              ))}
            </Stagger>
          </Card>
        </Reveal>

        <Reveal as="section" className={styles.visit} aria-labelledby="donde-estamos">
          <h2 id="donde-estamos" className={styles.heading}>
            Dónde estamos
          </h2>
          <div className={styles.visitGrid}>
            <Card padding="lg" className={styles.info}>
              <address className={styles.address}>
                {STORE_INFO.address}
                <br />
                {STORE_INFO.city}
              </address>

              <h3 id="horarios" className={styles.cardTitle}>
                Horarios
              </h3>
              <StoreStatus className={styles.status} />
              <StoreHours />

              <Button
                href={WHATSAPP_URL}
                size="lg"
                fullWidth
                target="_blank"
                rel="noopener noreferrer"
              >
                Escribinos por WhatsApp
              </Button>
            </Card>

            <Card padding="none" className={styles.mapCard}>
              <iframe
                className={styles.map}
                title="Mapa con la ubicación de Entre Hilos"
                src={STORE_INFO.mapsEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </Card>
          </div>
        </Reveal>
      </Container>
    </main>
  );
}
