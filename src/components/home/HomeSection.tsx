import { useId, type ReactNode } from "react";
import { Reveal } from "@/components/motion";
import { Container } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import styles from "./HomeSection.module.css";

/**
 * Sección de la home: título (`h2`) y bajada que aparecen con `Reveal`, y el contenido debajo.
 * El contenido va a todo el ancho: cada sección decide su propio contenedor y su propia animación.
 */
export default function HomeSection({
  id,
  title,
  description,
  tone = "bg",
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  /** `bg` es el crema de la página; `tint` el rosado suave. */
  tone?: "bg" | "tint";
  children: ReactNode;
}) {
  const headingId = useId();

  return (
    <section
      id={id}
      className={cx(styles.section, tone === "tint" && styles.tint)}
      aria-labelledby={headingId}
    >
      <Container>
        <Reveal className={styles.header}>
          <h2 id={headingId} className={styles.title}>
            {title}
          </h2>
          {description && <p className={styles.description}>{description}</p>}
        </Reveal>
      </Container>
      {children}
    </section>
  );
}
