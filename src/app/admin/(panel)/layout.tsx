import AdminShell from "@/components/admin/AdminShell";
import { requireAdmin } from "@/lib/session";

/**
 * Todo lo que cuelga de este grupo exige una administradora: sin sesión redirige a `/admin/login` y
 * con la sesión de un cliente responde 404. El grupo `(panel)` no suma nada a la URL; existe para
 * dejar `/admin/login` afuera. Pone alrededor de cada pantalla la estructura del panel (EH-68):
 * encabezado y navegación.
 *
 * **Este layout no basta.** Next renderiza el layout y la página en paralelo (el `redirect()` de acá
 * no impide que el contenido de la página viaje en la respuesta), no lo vuelve a ejecutar en cada
 * navegación y no protege las Server Actions ni las consultas a la base: cada página, acción y
 * consulta debe llamar a `requireAdmin()` por su cuenta (ver "Panel de administración" en CLAUDE.md).
 */
export default async function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAdmin();
  return <AdminShell userName={session.user.name}>{children}</AdminShell>;
}
