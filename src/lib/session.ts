import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminRole } from "@/lib/roles";

/** Adónde se manda a quien no inició sesión. La página la crean EH-65 (admin) y EH-66 (clientes). */
export const LOGIN_PATH = "/login";

/**
 * Sesión de quien hace el pedido, o `null`. Se memoiza por request: varias llamadas en el mismo
 * render consultan la base una sola vez. Lee la sesión **y el rol** de la base (no de la cookie).
 */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

/** Exige sesión iniciada; si no hay, redirige al login. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect(LOGIN_PATH);
  return session;
}

/**
 * Exige sesión de administradora. Sin sesión redirige al login; con sesión de otro rol responde 404
 * para no revelar que el panel existe. El rol sale de la base, nunca de algo que mande el cliente.
 */
export async function requireAdmin() {
  const session = await requireUser();
  if (!isAdminRole(session.user.role)) notFound();
  return session;
}
