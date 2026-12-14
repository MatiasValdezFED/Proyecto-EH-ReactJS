import { Skeleton } from "@/components/ui";
import styles from "./AdminPageSkeleton.module.css";

/**
 * Esqueleto de una pantalla del panel mientras llegan los datos. Imita el título y las tarjetas del
 * inicio para que, al llegar el contenido, no se mueva nada.
 */
export default function AdminPageSkeleton() {
  return (
    <div aria-busy="true" data-admin-screen>
      <p role="status" className="sr-only">
        Cargando…
      </p>
      <div className={styles.header} aria-hidden="true">
        <Skeleton shape="text" height="2rem" width="10rem" />
        <Skeleton shape="text" width="16rem" />
      </div>
      <div className={styles.grid} aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} shape="rect" height="6.5rem" />
        ))}
      </div>
    </div>
  );
}
