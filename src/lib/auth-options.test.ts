import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, it } from "vitest";
import {
  buildAuthOptions,
  getSocialProviders,
  SESSION_MAX_AGE_SECONDS,
  SESSION_UPDATE_AGE_SECONDS,
} from "./auth-options";

const env = {
  BETTER_AUTH_SECRET: "secreto-de-prueba-con-mas-de-32-caracteres-xx",
  BETTER_AUTH_URL: "http://localhost:3000",
};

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

  it("cuenta los intentos en la tabla rate_limit y bloquea al pasar el máximo (429)", async () => {
    const { auth, store } = createTestAuth();
    const signIn = () =>
      auth.handler(
        new Request("http://localhost:3000/api/auth/sign-in/email", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            origin: "http://localhost:3000",
            "x-forwarded-for": "203.0.113.7",
          },
          body: JSON.stringify({ email: "nadie@example.com", password: "clave-incorrecta-1" }),
        }),
      );

    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await signIn()).status);

    expect(statuses.slice(0, 3)).not.toContain(429);
    expect(statuses.at(-1)).toBe(429);
    // Los contadores están en la "base", así que valen para todas las instancias serverless.
    expect(store.rateLimit.length).toBeGreaterThan(0);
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
