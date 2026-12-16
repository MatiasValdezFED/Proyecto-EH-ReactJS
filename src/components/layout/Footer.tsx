import Link from "next/link";
import StoreHours from "@/components/store/StoreHours";
import StoreStatus from "@/components/store/StoreStatus";
import { Button, Container } from "@/components/ui";
import { CATEGORIES } from "@/lib/categories";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import { SITE_TITLE } from "@/lib/site";
import styles from "./Footer.module.css";

/**
 * Pie de página en columnas: marca con el botón de WhatsApp, la tienda (categorías y Nosotros),
 * contacto y horarios con el indicador "Abierto ahora". Los datos del local salen de `STORE_INFO`.
 * Los títulos de columna usan la fuente del cuerpo a propósito: así el footer no hace descargar la
 * de los encabezados en las páginas que no la usan.
 */
export default function Footer() {
  return (
    <footer className={styles.footer}>
      <Container>
        <div className={styles.grid}>
          <div className={styles.brand}>
            <p className={styles.name}>{SITE_TITLE}</p>
            <p className={styles.tagline}>
              Mercería familiar: hilos, lanas, tejidos y todo para tus labores.
            </p>
            <Button
              href={WHATSAPP_URL}
              variant="secondary"
              className={styles.cta}
              target="_blank"
              rel="noopener noreferrer"
            >
              Escribinos por WhatsApp
            </Button>
          </div>

          <nav aria-label="Pie de página" className={styles.column}>
            <h2 className={styles.heading}>Tienda</h2>
            <ul className={styles.list}>
              {CATEGORIES.map(({ slug, label }) => (
                <li key={slug}>
                  <Link href={`/category/${slug}`} prefetch={false}>
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/nosotros" prefetch={false}>
                  Nosotros
                </Link>
              </li>
            </ul>
          </nav>

          <div className={styles.column}>
            <h2 className={styles.heading}>Contacto</h2>
            <address className={styles.address}>
              {STORE_INFO.address}
              <br />
              {STORE_INFO.city}
            </address>
            <a href={`mailto:${STORE_INFO.email}`} className={styles.email}>
              {STORE_INFO.email}
            </a>
          </div>

          <div className={styles.column}>
            <h2 className={styles.heading}>Horarios</h2>
            <StoreStatus tone="inverse" className={styles.status} />
            <StoreHours tone="inverse" />
          </div>
        </div>

        <p className={styles.legal}>
          © {SITE_TITLE} ·{" "}
          <Link href="/privacidad" prefetch={false} className={styles.legalLink}>
            Política de privacidad
          </Link>
        </p>
      </Container>
    </footer>
  );
}
