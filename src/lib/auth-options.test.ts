import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, it } from "vitest";
import { upsertAdminAccount } from "./admin-account";
import {
  buildAuthOptions,
  getSocialProviders,
  SESSION_MAX_AGE_SECONDS,
  SESSION_UPDATE_AGE_SECONDS,
  SIGN_IN_MAX_PER_IP,
} from "./auth-options";
import { TOO_MANY_ATTEMPTS_MESSAGE } from "./login-messages";
import { LOGIN_MAX_FAILURES } from "./login-throttle";

const env = {
  BETTER_AUTH_SECRET: "secreto-de-prueba-con-mas-de-32-caracteres-xx",
  BETTER_AUTH_URL: "http://localhost:3000",
};

const PASSWORD = "una-clave-larga-123";

type TestAuth = ReturnType<typeof createTestAuth>["auth"];

function signIn(auth: TestAuth, email: string, password: string, ip = "203.0.113.7") {
  return auth.handler(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-forwarded-for": ip,
      },
      body: JSON.stringify({ email, password }),
    }),
  );
}

function createTestAuth(overrides: Record<string, string> = {}) {
  const store: Record<string, Record<string, unknown>[]> = {
    user: [],
    session: [],
    account: [],
    verification: [],
    rateLimit: [],
  };
  const auth = betterAuth(buildAuthOptions(memoryAdapter(store), { ...env, ...overrides }));
  return { auth, store };
}

describe("buildAuthOptions", () => {
  it("define y documenta la duración de la sesión", () => {
    const { auth } = createTestAuth();
    expect(auth.options.session).toMatchObject({
      expiresIn: SESSION_MAX_AGE_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
    });
    expect(SESSION_MAX_AGE_SECONDS).toBe(7 * 24 * 60 * 60);
  });

  it("no tiene caché de cookie de sesión: el rol se lee siempre de la base", () => {
    const { auth } = createTestAuth();
    expect(auth.options.session).not.toHaveProperty("cookieCache");
  });

  it("guarda el límite de intentos en la base y no en memoria", () => {
    const { auth } = createTestAuth();
    expect(auth.options.rateLimit).toMatchObject({ enabled: true, storage: "database" });
  });

  it("cookies httpOnly y sameSite=lax; secure solo en producción", () => {
    const dev = buildAuthOptions(memoryAdapter({}), { ...env, NODE_ENV: "development" });
    const prod = buildAuthOptions(memoryAdapter({}), { ...env, NODE_ENV: "production" });

    expect(dev.advanced).toMatchObject({
      useSecureCookies: false,
      defaultCookieAttributes: { httpOnly: true, secure: false, sameSite: "lax" },
    });
    expect(prod.advanced).toMatchObject({
      useSecureCookies: true,
      defaultCookieAttributes: { httpOnly: true, secure: true, sameSite: "lax" },
    });
  });

  it("no permite el registro público por email", async () => {
    const { auth, store } = createTestAuth();

    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({
          email: "x@example.com",
          password: "una-clave-larga-123",
          name: "X",
        }),
      }),
    );

    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(store.user).toHaveLength(0);
  });

  it("un usuario nuevo recibe el rol customer", async () => {
    const { auth } = createTestAuth();
    const context = await auth.$context;
    const created = await context.internalAdapter.createUser(
      { email: "ana@example.com", name: "Ana", emailVerified: true },
      { method: "oauth" },
    );
    expect(created.role).toBe("customer");
  });

  it("limita por IP los ingresos y guarda los contadores en rate_limit (429)", async () => {
    const { auth, store } = createTestAuth();
    const statuses: number[] = [];
    for (let i = 0; i < SIGN_IN_MAX_PER_IP + 2; i++) {
      // El email cambia en cada intento: el bloqueo es el de la IP, no el del email.
      statuses.push((await signIn(auth, `persona${i}@example.com`, "clave-incorrecta-1")).status);
    }

    expect(statuses.slice(0, SIGN_IN_MAX_PER_IP)).not.toContain(429);
    expect(statuses.slice(SIGN_IN_MAX_PER_IP)).toEqual([429, 429]);
    // Los contadores están en la "base", así que valen para todas las instancias serverless.
    expect(store.rateLimit.length).toBeGreaterThan(0);
  });
});

describe("ingreso de la administradora", () => {
  async function authWithAdmin() {
    const test = createTestAuth();
    await upsertAdminAccount(await test.auth.$context, {
      email: "duena@example.com",
      password: PASSWORD,
      name: "Dueña",
    });
    return test;
  }

  it("ingresa con email y contraseña correctos y recibe la cookie de sesión", async () => {
    const { auth } = await authWithAdmin();

    const response = await signIn(auth, "duena@example.com", PASSWORD);

    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("better-auth.session_token");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("responde igual para un email inexistente y para una contraseña errónea", async () => {
    const { auth } = await authWithAdmin();

    const unknownEmail = await signIn(auth, "nadie@example.com", PASSWORD, "203.0.113.1");
    const wrongPassword = await signIn(
      auth,
      "duena@example.com",
      "otra-clave-incorrecta",
      "203.0.113.2",
    );

    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(await unknownEmail.json()).toEqual(await wrongPassword.json());
  });

  it("bloquea el email tras varios fallos aunque cambie la IP, y también al acertar", async () => {
    const { auth, store } = await authWithAdmin();

    for (let i = 0; i < LOGIN_MAX_FAILURES; i++) {
      const response = await signIn(
        auth,
        "duena@example.com",
        "clave-incorrecta-1",
        `198.51.100.${i}`,
      );
      expect(response.status).toBe(401);
    }

    // IP nueva y contraseña correcta: sigue bloqueado durante la ventana.
    const blocked = await signIn(auth, "duena@example.com", PASSWORD, "192.0.2.50");
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).message).toBe(TOO_MANY_ATTEMPTS_MESSAGE);
    expect(store.rateLimit.some((row) => String(row.key).startsWith("login-fail:"))).toBe(true);
  });

  it("el bloqueo cuenta igual para un email que no existe (no revela cuentas)", async () => {
    const { auth } = await authWithAdmin();

    for (let i = 0; i < LOGIN_MAX_FAILURES; i++) {
      await signIn(auth, "nadie@example.com", "clave-incorrecta-1", `198.51.100.${i}`);
    }
    const blocked = await signIn(auth, "nadie@example.com", "clave-incorrecta-1", "192.0.2.50");

    expect(blocked.status).toBe(429);
  });

  it("un ingreso correcto borra los fallos acumulados", async () => {
    const { auth, store } = await authWithAdmin();

    for (let i = 0; i < LOGIN_MAX_FAILURES - 1; i++) {
      await signIn(auth, "duena@example.com", "clave-incorrecta-1", `198.51.100.${i}`);
    }
    expect((await signIn(auth, "duena@example.com", PASSWORD, "192.0.2.60")).status).toBe(200);

    expect(store.rateLimit.some((row) => String(row.key).startsWith("login-fail:"))).toBe(false);
    // Y vuelve a tener todos los intentos.
    expect((await signIn(auth, "duena@example.com", "mal", "192.0.2.61")).status).toBe(401);
  });
});

describe("getSocialProviders", () => {
  it("activa Google solo si están las dos variables", () => {
    expect(getSocialProviders({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "sec" })).toEqual({
      google: { clientId: "id", clientSecret: "sec" },
    });
    expect(getSocialProviders({ GOOGLE_CLIENT_ID: "id" })).toEqual({});
    expect(getSocialProviders({ GOOGLE_CLIENT_SECRET: "sec" })).toEqual({});
    expect(getSocialProviders({})).toEqual({});
  });
});
