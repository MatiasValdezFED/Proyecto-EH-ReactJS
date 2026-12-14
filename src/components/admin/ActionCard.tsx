import Link from "next/link";
import { Badge, Card } from "@/components/ui";
import styles from "./ActionCard.module.css";

/**
 * Acceso grande a una tarea del panel ("Cargar producto"). Sin `href` la tarea todavía no existe:
 * se muestra apagada y con "Próximamente", en vez de un enlace que termina en una página 404.
 */
export default function ActionCard({
  title,
  text,
  icon,
  href,
}: {
  title: string;
  text: string;
  icon: React.ReactNode;
  href?: string;
}) {
  const content = (
    <>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.body}>
        <span className={styles.title}>{title}</span>
        <span className={styles.text}>{text}</span>
        {!href && (
          <Badge variant="neutral" className={styles.badge}>
            Próximamente
          </Badge>
        )}
      </span>
    </>
  );

  return (
    <Card as="li" padding="none" interactive={Boolean(href)} className={styles.card}>
      {href ? (
        <Link href={href} className={styles.link}>
          {content}
        </Link>
      ) : (
        <div className={styles.link} data-disabled="true">
          {content}
        </div>
      )}
    </Card>
  );
}
