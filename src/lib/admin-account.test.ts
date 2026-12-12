import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, it } from "vitest";
import { upsertAdminAccount } from "./admin-account";
import { buildAuthOptions } from "./auth-options";

const env = {
  BETTER_AUTH_SECRET: "secreto-de-prueba-con-mas-de-32-caracteres-xx",
  BETTER_AUTH_URL: "http://localhost:3000",
};
const credentials = { email: "duena@example.com", password: "una-clave-larga-123", name: "Dueña" };

function setup() {
  const store: Record<string, Record<string, unknown>[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
    rateLimit: [],
  };
  const auth = betterAuth(buildAuthOptions(memoryAdapter(store), env));
  return { auth, store };
}

describe("upsertAdminAccount", () => {
  it("crea la usuaria con rol admin y una cuenta con contraseña hasheada", async () => {
    const { auth, store } = setup();

    await expect(upsertAdminAccount(await auth.$context, credentials)).resolves.toBe("created");

    expect(store.user).toHaveLength(1);
    expect(store.user[0]).toMatchObject({ email: "duena@example.com", role: "admin" });
    expect(store.account).toHaveLength(1);
    const hash = String(store.account[0].password);
    expect(hash).not.toContain(credentials.password);
    // Es el hash de la librería: la misma verificación que usa al iniciar sesión lo acepta.
    const context = await auth.$context;
    await expect(context.password.verify({ hash, password: credentials.password })).resolves.toBe(
      true,
    );
  });

  it("es idempotente: si ya existe, actualiza la contraseña y no duplica nada", async () => {
    const { auth, store } = setup();
    await upsertAdminAccount(await auth.$context, credentials);
    const firstHash = store.account[0].password;

    const result = await upsertAdminAccount(await auth.$context, {
      ...credentials,
      password: "otra-clave-nueva-456",
    });

    expect(result).toBe("updated");
    expect(store.user).toHaveLength(1);
    expect(store.account).toHaveLength(1);
    expect(store.account[0].password).not.toBe(firstHash);
    const context = await auth.$context;
    await expect(
      context.password.verify({
        hash: String(store.account[0].password),
        password: "otra-clave-nueva-456",
      }),
    ).resolves.toBe(true);
  });

  it("al resetear la contraseña cierra las sesiones abiertas", async () => {
    const { auth, store } = setup();
    await upsertAdminAccount(await auth.$context, credentials);
    const context = await auth.$context;
    await context.internalAdapter.createSession(String(store.user[0].id));
    expect(store.session).toHaveLength(1);

    await upsertAdminAccount(context, { ...credentials, password: "otra-clave-nueva-456" });

    expect(store.session).toHaveLength(0);
  });

  it("si el email era de un cliente, lo pasa a admin y le agrega la contraseña", async () => {
    const { auth, store } = setup();
    const context = await auth.$context;
    await context.internalAdapter.createUser(
      { email: "duena@example.com", name: "Dueña", emailVerified: true },
      { method: "oauth" },
    );
    expect(store.user[0].role).toBe("customer");

    await expect(upsertAdminAccount(context, credentials)).resolves.toBe("updated");

    expect(store.user).toHaveLength(1);
    expect(store.user[0].role).toBe("admin");
    expect(store.account.filter((a) => a.providerId === "credential")).toHaveLength(1);
  });
});
