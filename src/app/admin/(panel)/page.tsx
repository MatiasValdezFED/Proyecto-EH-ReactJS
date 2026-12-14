import type { Metadata } from "next";
import { FaBoxOpen, FaPlus } from "react-icons/fa6";
import ActionCard from "@/components/admin/ActionCard";
import EmptyState from "@/components/admin/EmptyState";
import PageHeader from "@/components/admin/PageHeader";
import StatCard from "@/components/admin/StatCard";
import { ADMIN_PRODUCTS_PATH } from "@/lib/admin-paths";
import { getAdminSummary } from "@/lib/admin-products";
import { LOW_STOCK_THRESHOLD } from "@/lib/config";
import { requireAdmin } from "@/lib/session";
import styles from "./page.module.css";

// Sin `metadata` estática: Next la resuelve aunque el layout responda 404 y el título delataría el
// panel a un cliente logueado (ver "Panel de administración" en CLAUDE.md). `generateMetadata` verifica
// la sesión antes.
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: "Inicio del panel" };
}

export default async function AdminHomePage() {
  // Next renderiza el layout y la página en paralelo: el `redirect()` del layout no impide que el
  // contenido de la página viaje en la respuesta. Por eso cada página verifica por su cuenta.
  await requireAdmin();
  const summary = await getAdminSummary();

  return (
    <>
      <PageHeader title="Inicio" text="Así está tu tienda hoy." />

      <section aria-labelledby="resumen-titulo" className={styles.section}>
        <h2 id="resumen-titulo" className={styles.sectionTitle}>
          Tus productos
        </h2>
        {summary.total === 0 ? (
          <EmptyState
            title="Todavía no cargaste productos"
            text="Cuando cargues el primero, vas a ver acá cuántos tenés, cuáles se agotaron y cuáles están por agotarse."
          />
        ) : (
          <ul className={styles.stats}>
            <StatCard label="Productos en total" value={summary.total} />
            <StatCard label="Publicados" value={summary.published} note="Se ven en la tienda" />
            <StatCard label="Ocultos" value={summary.hidden} note="No se ven en la tienda" />
            <StatCard
              label="Agotados"
              value={summary.outOfStock}
              note="Sin unidades"
              tone={summary.outOfStock > 0 ? "error" : "neutral"}
            />
            <StatCard
              label="Con stock bajo"
              value={summary.lowStock}
              note={`Quedan ${LOW_STOCK_THRESHOLD} o menos`}
              tone={summary.lowStock > 0 ? "warning" : "neutral"}
            />
          </ul>
        )}
      </section>

      <section aria-labelledby="acciones-titulo" className={styles.section}>
        <h2 id="acciones-titulo" className={styles.sectionTitle}>
          ¿Qué querés hacer?
        </h2>
        {/* "Cargar producto" sin `href`: la pantalla de alta llega con EH-72. */}
        <ul className={styles.actions}>
          <ActionCard
            title="Cargar producto"
            text="Sumá un producto nuevo a la tienda."
            icon={<FaPlus />}
          />
          <ActionCard
            title="Ver mis productos"
            text="Mirá todo lo que cargaste."
            icon={<FaBoxOpen />}
            href={ADMIN_PRODUCTS_PATH}
          />
        </ul>
      </section>
    </>
  );
}
