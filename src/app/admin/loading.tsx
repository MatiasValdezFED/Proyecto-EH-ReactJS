import AdminPageSkeleton from "@/components/admin/AdminPageSkeleton";
import styles from "./loading.module.css";

/**
 * Mientras el layout del panel verifica la sesión todavía no hay estructura: sin este archivo se
 * vería el esqueleto del catálogo de la tienda (el de la raíz).
 */
export default function Loading() {
  return (
    <main className={styles.page}>
      <AdminPageSkeleton />
    </main>
  );
}
