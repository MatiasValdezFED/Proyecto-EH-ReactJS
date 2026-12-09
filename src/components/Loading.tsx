import styles from "./Loading.module.css";

/** Indicador de carga para los `loading.tsx` de las rutas. */
export default function Loading() {
  return (
    <div className={styles.loading}>
      <div className={styles.spinner} role="status">
        <span className="sr-only">Cargando...</span>
      </div>
    </div>
  );
}
