import { Container } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
import styles from "./page.module.css";

// Sin `metadata.title`: Next resuelve la metadata aunque el layout responda 404, así que un título
// propio delataría el panel a un cliente logueado (ver "Panel de administración" en CLAUDE.md).
// Pantalla provisoria: EH-68 la reemplaza por la estructura real del panel (navegación y resumen).
export default async function AdminHomePage() {
  // Next renderiza el layout y la página en paralelo: el `redirect()` del layout no impide que el
  // contenido de la página viaje en la respuesta. Por eso cada página verifica por su cuenta.
  await requireAdmin();
  return (
    <main className={styles.page}>
      <Container size="narrow">
        <h1 className={styles.title}>Panel de administración</h1>
        <p className={styles.text}>Ingresaste correctamente. El panel se está armando.</p>
      </Container>
    </main>
  );
}
