import Image from "next/image";
import { HERO_POSTER, HERO_VIDEO } from "@/components/home/Hero";
import HeroVideo from "@/components/home/HeroVideo";
import styles from "./CategoryBanner.module.css";

/**
 * Banner con saludo de las páginas de categoría (la home usa `home/Hero`). Igual que el héroe: la
 * portada es una imagen que se pide con prioridad (es el LCP) y el video de fondo lo monta
 * `HeroVideo` recién después de la carga, encima de la portada; con `prefers-reduced-motion` no se
 * monta. Sin portada, el video (grande y tardío) pasaba a ser el LCP: 3,2 s medidos en EH-56.
 */
export default function CategoryBanner({ greeting }: { greeting: string }) {
  return (
    <div className={styles.banner}>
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
      <p className={styles.greeting}>{greeting}</p>
    </div>
  );
}
