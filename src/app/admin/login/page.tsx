import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { Container } from "@/components/ui";
import { ADMIN_HOME } from "@/lib/admin-paths";
import { isAdminRole } from "@/lib/roles";
import { getSession } from "@/lib/session";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Ingresar al panel",
  // El panel no es para buscadores (la protección completa de /admin llega con EH-67).
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  // Quien ya ingresó va directo al panel. Un cliente (rol `customer`) ve el formulario: no tiene
  // forma de entrar con él, y el panel igualmente le responde 404.
  const session = await getSession();
  if (session && isAdminRole(session.user.role)) redirect(ADMIN_HOME);

  return (
    <main className={styles.page} data-admin-screen>
      <Container size="narrow">
        <header className={styles.header}>
          <h1 className={styles.title}>Ingresar al panel</h1>
          <p className={styles.subtitle}>Acceso para la administración de Entre Hilos.</p>
        </header>
        <AdminLoginForm />
      </Container>
    </main>
  );
}
