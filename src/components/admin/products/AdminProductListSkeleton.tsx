import { Skeleton } from "@/components/ui";
import styles from "./AdminProductListSkeleton.module.css";

const ROWS = 6;

/**
 * Esqueleto de la lista de productos: el título, los filtros y las filas, con las medidas de la
 * lista real para que al llegar el contenido no se mueva nada.
 */
export default function AdminProductListSkeleton() {
  return (
    <div aria-busy="true" data-admin-screen>
      <p role="status" className="sr-only">
        Cargando productos…
      </p>
      <div className={styles.header} aria-hidden="true">
        <Skeleton shape="text" height="2rem" width="12rem" />
        <Skeleton shape="text" width="18rem" />
      </div>
      <div className={styles.filters} aria-hidden="true">
        <Skeleton shape="rect" height="4.5rem" />
        <Skeleton shape="rect" height="4.5rem" />
      </div>
      <div className={styles.rows} aria-hidden="true">
        {Array.from({ length: ROWS }, (_, index) => (
          <Skeleton key={index} shape="rect" height="6.5rem" />
        ))}
      </div>
    </div>
  );
}
