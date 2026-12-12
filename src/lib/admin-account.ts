import type { UserRole } from "@/lib/roles";
import type { AdminCredentials } from "@/lib/validation/admin-credentials";

/** Rol que recibe la administradora. */
const ADMIN_ROLE: UserRole = "admin";

type StoredUser = { id: string };

/**
 * Lo que se usa del contexto de Better Auth (`await auth.$context`). Se declara a mano para no
 * depender de tipos internos de la librería y poder probarlo con un adaptador en memoria.
 */
export type AdminAccountContext = {
  password: { hash: (password: string) => Promise<string> };
  internalAdapter: {
    findUserByEmail: (email: string) => Promise<{ user: StoredUser } | null>;
    createUser: (
      user: { email: string; name: string; emailVerified: boolean; role: string },
      source: { method: string },
    ) => Promise<StoredUser>;
    updateUser: (
      userId: string,
      data: { role: string; emailVerified: boolean },
    ) => Promise<unknown>;
    findCredentialAccount: (userId: string) => Promise<unknown | null>;
    updatePassword: (userId: string, passwordHash: string) => Promise<void>;
    linkAccount: (account: {
      userId: string;
      providerId: string;
      accountId: string;
      password: string;
    }) => Promise<unknown>;
    deleteUserSessions: (userId: string) => Promise<void>;
  };
};

/**
 * Crea la cuenta de la administradora o, si ya existe un usuario con ese email, le resetea la
 * contraseña (sirve de recuperación: no hay "olvidé mi contraseña" por email). Siempre queda con
 * rol `admin` y se cierran sus sesiones abiertas.
 *
 * La contraseña se hashea con el mismo algoritmo que usa la librería al iniciar sesión
 * (`context.password.hash`); no hay un hash propio.
 */
export async function upsertAdminAccount(
  context: AdminAccountContext,
  { email, password, name }: AdminCredentials,
): Promise<"created" | "updated"> {
  const { internalAdapter } = context;
  const passwordHash = await context.password.hash(password);
  const existing = await internalAdapter.findUserByEmail(email);

  if (!existing) {
    const user = await internalAdapter.createUser(
      { email, name, emailVerified: true, role: ADMIN_ROLE },
      { method: "admin" },
    );
    await internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: passwordHash,
    });
    return "created";
  }

  const { user } = existing;
  await internalAdapter.updateUser(user.id, { role: ADMIN_ROLE, emailVerified: true });
  if (await internalAdapter.findCredentialAccount(user.id)) {
    await internalAdapter.updatePassword(user.id, passwordHash);
  } else {
    // Cuenta que existía solo con Google: se le agrega el ingreso con contraseña.
    await internalAdapter.linkAccount({
      userId: user.id,
      providerId: "credential",
      accountId: user.id,
      password: passwordHash,
    });
  }
  await internalAdapter.deleteUserSessions(user.id);
  return "updated";
}
