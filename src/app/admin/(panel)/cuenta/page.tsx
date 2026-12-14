import type { Metadata } from "next";
import ChangePasswordForm from "@/components/admin/ChangePasswordForm";
import PageHeader from "@/components/admin/PageHeader";
import SignOutButton from "@/components/admin/SignOutButton";
import { Card } from "@/components/ui";
import { requireAdmin } from "@/lib/session";
import styles from "./page.module.css";

// Sin `metadata` estática (ver "Panel de administración" en CLAUDE.md).
export async function generateMetadata(): Promise<Metadata> {
  await requireAdmin();
  return { title: "Mi cuenta" };
}

export default async function AdminAccountPage() {
  // Cada página del panel verifica la sesión por su cuenta: el layout no alcanza.
  const session = await requireAdmin();

  return (
    <>
      <PageHeader title="Mi cuenta" text="Tu contraseña y tu sesión." />

      <div className={styles.columns}>
        <Card as="section" aria-labelledby="password-titulo" padding="md">
          <h2 id="password-titulo" className={styles.title}>
            Cambiar la contraseña
          </h2>
          <ChangePasswordForm />
        </Card>

        <Card as="section" aria-labelledby="sesion-titulo" padding="md">
          <h2 id="sesion-titulo" className={styles.title}>
            Tu sesión
          </h2>
          <p className={styles.text}>
            Ingresaste como <strong>{session.user.email}</strong>.
          </p>
          <p className={styles.text}>
            Si usás una computadora que no es tuya, cerrá la sesión al terminar.
          </p>
          <SignOutButton variant="secondary" size="lg" fullWidth>
            Cerrar sesión
          </SignOutButton>
        </Card>
      </div>
    </>
  );
}
