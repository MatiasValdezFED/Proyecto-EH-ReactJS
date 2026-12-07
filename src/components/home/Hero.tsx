import Image from "next/image";
import { Button, Container } from "@/components/ui";
import HeroVideo from "./HeroVideo";
import styles from "./Hero.module.css";

export const HERO_POSTER = "/images/hero-poster.jpg";
export const HERO_VIDEO = "/videos/lanas2.mp4";

export type HeroProps = {
  title: string;
  subtitle: string;
  cta: { href: string; label: string };
};

/**
 * Héroe de la home: un mensaje y un botón sobre la foto de lanas, con el video encima cuando
 * carga. La imagen de portada se pide con prioridad (es el LCP); el texto entra con un fundido y
 * una subida de 16 px.
 */
export default function Hero({ title, subtitle, cta }: HeroProps) {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <Image
        className={styles.poster}
        src={HERO_POSTER}
        alt=""
        fill
        preload
        fetchPriority="high"
        sizes="100vw"
        quality={50}
      />
      <HeroVideo src={HERO_VIDEO} className={styles.video} />
      <div className={styles.scrim} aria-hidden="true" />
      <Container className={styles.content}>
        <h1 id="hero-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.subtitle}>{subtitle}</p>
        <div className={styles.actions}>
          <Button href={cta.href} size="lg" className={styles.cta}>
            {cta.label}
          </Button>
        </div>
      </Container>
    </section>
  );
}
