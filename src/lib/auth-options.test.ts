import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { describe, expect, it } from "vitest";
import { upsertAdminAccount } from "./admin-account";
import {
  buildAuthOptions,
  getBaseURL,
  getSocialProviders,
  isGoogleConfigured,
  SESSION_MAX_AGE_SECONDS,
  SESSION_UPDATE_AGE_SECONDS,
  SIGN_IN_MAX_PER_IP,
} from "./auth-options";
import { TOO_MANY_ATTEMPTS_MESSAGE } from "./login-messages";
import { LOGIN_MAX_FAILURES } from "./login-throttle";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
} from "./validation/admin-credentials";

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

describe("cambio de contraseña de la administradora (EH-68)", () => {
  const NEW_PASSWORD = "otra-clave-bien-larga-456";

  async function signedIn() {
    const test = createTestAuth();
    await upsertAdminAccount(await test.auth.$context, {
      email: "duena@example.com",
      password: PASSWORD,
      name: "Dueña",
    });
    const response = await signIn(test.auth, "duena@example.com", PASSWORD);
    const cookie = (response.headers.get("set-cookie") ?? "").split(";")[0];
    return { ...test, cookie };
  }

  function changePassword(auth: TestAuth, cookie: string, body: Record<string, unknown>) {
    return auth.handler(
      new Request("http://localhost:3000/api/auth/change-password", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          cookie,
          "x-forwarded-for": "203.0.113.9",
        },
        body: JSON.stringify(body),
      }),
    );
  }

  it("el servidor exige el mismo largo mínimo que el script de creación", () => {
    const { auth } = createTestAuth();
    expect(auth.options.emailAndPassword).toMatchObject({
      minPasswordLength: ADMIN_PASSWORD_MIN_LENGTH,
      maxPasswordLength: ADMIN_PASSWORD_MAX_LENGTH,
    });
  });

  it("cambia la contraseña con la actual correcta y después ingresa con la nueva", async () => {
    const { auth, cookie } = await signedIn();

    const changed = await changePassword(auth, cookie, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
      revokeOtherSessions: true,
    });

    expect(changed.status).toBe(200);
    expect((await signIn(auth, "duena@example.com", NEW_PASSWORD, "203.0.113.20")).status).toBe(
      200,
    );
    expect((await signIn(auth, "duena@example.com", PASSWORD, "203.0.113.21")).status).toBe(401);
  });

  it("rechaza la contraseña actual incorrecta y no cambia nada", async () => {
    const { auth, cookie } = await signedIn();

    const rejected = await changePassword(auth, cookie, {
      currentPassword: "no-es-la-actual-1",
      newPassword: NEW_PASSWORD,
    });

    expect(rejected.status).toBe(400);
    expect((await rejected.json()).code).toBe("INVALID_PASSWORD");
    expect((await signIn(auth, "duena@example.com", PASSWORD, "203.0.113.22")).status).toBe(200);
  });

  it("rechaza una nueva más corta que el mínimo aunque la actual sea correcta", async () => {
    const { auth, cookie } = await signedIn();

    const rejected = await changePassword(auth, cookie, {
      currentPassword: PASSWORD,
      newPassword: "a".repeat(ADMIN_PASSWORD_MIN_LENGTH - 1),
    });

    expect(rejected.status).toBe(400);
    expect((await signIn(auth, "duena@example.com", PASSWORD, "203.0.113.23")).status).toBe(200);
  });

  it("sin sesión no cambia nada", async () => {
    const { auth } = await signedIn();

    const rejected = await changePassword(auth, "", {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    expect(rejected.status).toBe(401);
  });
});

describe("ingreso de clientes con Google (EH-66)", () => {
  const ADMIN_EMAIL = "duena@example.com";

  /**
   * Una instancia con las opciones reales de `buildAuthOptions`, pero con Google simulado: el
   * `idToken` se da por válido y el perfil sale de `profile`. Así se ejercita la lógica de cuentas de
   * Better Auth (alta, vinculación, rol) sin llamar a Google.
   */
  type GoogleProfile = { id: string; email: string; name: string };

  /** `idToken` sin firmar con el perfil adentro: la verificación de la firma está simulada. */
  function googleIdToken(profile: GoogleProfile) {
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
    return [
      encode({ alg: "none", typ: "JWT" }),
      encode({
        sub: profile.id,
        email: profile.email,
        email_verified: true,
        name: profile.name,
        picture: "https://example.com/a.png",
      }),
      "firma",
    ].join(".");
  }

  function createGoogleAuth(profile: GoogleProfile) {
    const store: Record<string, Record<string, unknown>[]> = {
      user: [],
      session: [],
      account: [],
      verification: [],
      rateLimit: [],
    };
    const options = buildAuthOptions(memoryAdapter(store), env);
    const auth = betterAuth({
      ...options,
      socialProviders: {
        google: {
          clientId: "id-de-prueba",
          clientSecret: "secreto-de-prueba",
          verifyIdToken: async () => true,
        },
      },
    });
    return { auth, store, token: googleIdToken(profile) };
  }

  async function signInWithGoogle({ auth, token }: ReturnType<typeof createGoogleAuth>) {
    const response = await auth.api.signInSocial({
      body: { provider: "google", idToken: { token } },
      asResponse: true,
    });
    const body = response.ok ? null : ((await response.clone().json()) as { code?: string });
    return { status: response.status, code: body?.code, response };
  }

  it("la vinculación automática por email está desactivada", () => {
    const { auth } = createTestAuth();
    expect(auth.options.account).toMatchObject({ accountLinking: { enabled: false } });
  });

  it("un cliente nuevo que entra con Google queda con el rol customer", async () => {
    const test = createGoogleAuth({ id: "google-ana", email: "ana@example.com", name: "Ana" });
    const { store } = test;
    const { status, response } = await signInWithGoogle(test);

    expect(status).toBe(200);
    expect(store.user).toHaveLength(1);
    expect(store.user[0]).toMatchObject({ email: "ana@example.com", role: "customer" });
    expect(store.account[0]).toMatchObject({ providerId: "google", accountId: "google-ana" });
    expect(response.headers.get("set-cookie")).toContain("session_token");
  });

  it("el mismo cliente puede volver a entrar sin duplicar la cuenta ni cambiar el rol", async () => {
    const test = createGoogleAuth({ id: "google-ana", email: "ana@example.com", name: "Ana" });
    const { store } = test;
    await signInWithGoogle(test);
    const second = await signInWithGoogle(test);

    expect(second.status).toBe(200);
    expect(store.user).toHaveLength(1);
    expect(store.account).toHaveLength(1);
    expect(store.user[0]).toMatchObject({ role: "customer" });
  });

  it("un Google con el email de la administradora no se vincula a su cuenta ni hereda el rol", async () => {
    const test = createGoogleAuth({
      id: "google-impostor",
      email: ADMIN_EMAIL,
      name: "Otra persona",
    });
    const { auth, store } = test;
    await upsertAdminAccount(await auth.$context, {
      email: ADMIN_EMAIL,
      password: PASSWORD,
      name: "Dueña",
    });
    const accountsBefore = store.account.length;
    const result = await signInWithGoogle(test);

    // El ingreso falla por la vinculación (no por otro motivo): no hay sesión y no se crea ni se
    // vincula ninguna cuenta de Google.
    expect(result).toMatchObject({ status: 401, code: "OAUTH_LINK_ERROR" });
    expect(store.session).toHaveLength(0);
    expect(store.account).toHaveLength(accountsBefore);
    expect(store.account.some((row) => row.providerId === "google")).toBe(false);
    expect(store.user).toHaveLength(1);
    expect(store.user[0]).toMatchObject({ email: ADMIN_EMAIL, role: "admin" });
  });

  it("isGoogleConfigured pide las dos variables", () => {
    expect(isGoogleConfigured({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" })).toBe(true);
    expect(isGoogleConfigured({ GOOGLE_CLIENT_ID: "a" })).toBe(false);
    expect(isGoogleConfigured({})).toBe(false);
  });
});

describe("sesión, cookies y destinos de retorno (EH-77)", () => {
  async function authWithAdmin(overrides: Record<string, string> = {}) {
    const test = createTestAuth(overrides);
    await upsertAdminAccount(await test.auth.$context, {
      email: "duena@example.com",
      password: PASSWORD,
      name: "Dueña",
    });
    return test;
  }

  /** Arma el encabezado `Cookie` con las cookies que mandó `Set-Cookie`. */
  const cookieHeader = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; ");

  const getSession = (auth: TestAuth, cookie: string) =>
    auth.handler(
      new Request("http://localhost:3000/api/auth/get-session", { headers: { cookie } }),
    );

  it("en producción la cookie de sesión es HttpOnly, Secure, SameSite=Lax y dura 7 días", async () => {
    const { auth } = await authWithAdmin({ NODE_ENV: "production" });
    const response = await signIn(auth, "duena@example.com", PASSWORD);
    const cookie = response.headers.getSetCookie().find((c) => c.includes("session_token")) ?? "";

    expect(cookie).toMatch(/^__Secure-better-auth\.session_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//i);
    expect(cookie).toContain(`Max-Age=${SESSION_MAX_AGE_SECONDS}`);
    // Sin `Domain`: la cookie no se comparte con subdominios.
    expect(cookie).not.toMatch(/Domain=/i);
  });

  it("cerrar sesión invalida la sesión en el servidor: la misma cookie deja de servir", async () => {
    const { auth, store } = await authWithAdmin();
    const signedIn = await signIn(auth, "duena@example.com", PASSWORD);
    const cookie = cookieHeader(signedIn);
    expect(store.session).toHaveLength(1);

    const before = await getSession(auth, cookie);
    expect(await before.json()).toMatchObject({ user: { email: "duena@example.com" } });

    const signOut = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-out", {
        method: "POST",
        headers: { cookie, origin: "http://localhost:3000", "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(signOut.status).toBe(200);
    // La fila de la sesión se borra de la base; no alcanza con que el navegador olvide la cookie.
    expect(store.session).toHaveLength(0);

    // Quien se haya quedado con la cookie vieja (robada, copiada) ya no entra.
    const after = await getSession(auth, cookie);
    expect(await after.json()).toBeNull();
  });

  it("una cookie de sesión inventada no sirve", async () => {
    const { auth } = await authWithAdmin();
    const response = await getSession(auth, "better-auth.session_token=inventada.firma");
    expect(await response.json()).toBeNull();
  });

  it.each([
    ["https://evil.example/robo", "callbackURL"],
    ["//evil.example/robo", "callbackURL"],
    ["https://evil.example/robo", "errorCallbackURL"],
    ["https://evil.example/robo", "newUserCallbackURL"],
  ])("rechaza el destino externo %s en %s al ingresar con Google", async (url, field) => {
    const { auth } = createTestAuth({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secreto" });
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ provider: "google", callbackURL: "/", [field]: url }),
      }),
    );
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ message: expect.stringMatching(/callbackURL/i) });
  });

  it("acepta un destino relativo del propio sitio", async () => {
    const { auth } = createTestAuth({ GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secreto" });
    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ provider: "google", callbackURL: "/item/abc" }),
      }),
    );
    expect(response.status).toBe(200);
  });

  it("rechaza un cierre de sesión pedido desde otro sitio (CSRF)", async () => {
    const { auth, store } = await authWithAdmin();
    const cookie = cookieHeader(await signIn(auth, "duena@example.com", PASSWORD));

    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-out", {
        method: "POST",
        headers: { cookie, origin: "https://evil.example", "content-type": "application/json" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(403);
    expect(store.session).toHaveLength(1);
  });

  it("rechaza un cambio de contraseña pedido desde otro sitio (CSRF)", async () => {
    const { auth } = await authWithAdmin();
    const cookie = cookieHeader(await signIn(auth, "duena@example.com", PASSWORD));

    const response = await auth.handler(
      new Request("http://localhost:3000/api/auth/change-password", {
        method: "POST",
        headers: { cookie, origin: "https://evil.example", "content-type": "application/json" },
        body: JSON.stringify({
          currentPassword: PASSWORD,
          newPassword: "una-clave-nueva-muy-larga-456",
        }),
      }),
    );
    expect(response.status).toBe(403);
    // La contraseña sigue siendo la de antes.
    expect((await signIn(auth, "duena@example.com", PASSWORD, "203.0.113.50")).status).toBe(200);
  });
});

describe("URL base en los Preview Deployments", () => {
  const preview = {
    BETTER_AUTH_URL: "",
    VERCEL_ENV: "preview",
    VERCEL_URL: "tienda-abc123.vercel.app",
    VERCEL_BRANCH_URL: "tienda-git-rama.vercel.app",
  };

  async function signInFrom(
    host: string,
    origin = `https://${host}`,
    { auth } = createTestAuth(preview),
  ) {
    const context = await auth.$context;
    await upsertAdminAccount(context, { email: "a@example.com", password: PASSWORD, name: "A" });
    return auth.handler(
      new Request(`https://${host}/api/auth/sign-in/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin, host },
        body: JSON.stringify({ email: "a@example.com", password: PASSWORD }),
      }),
    );
  }

  it("se puede ingresar desde la dirección del despliegue y desde la de la rama", async () => {
    expect((await signInFrom(preview.VERCEL_URL)).status).toBe(200);
    expect((await signInFrom(preview.VERCEL_BRANCH_URL)).status).toBe(200);
  });

  it("la sesión se lee en el servidor solo con los encabezados del pedido", async () => {
    const test = createTestAuth(preview);
    const host = preview.VERCEL_BRANCH_URL;
    const response = await signInFrom(host, `https://${host}`, test);
    const cookie = response.headers.get("set-cookie")!.split(";")[0];

    const current = await test.auth.api.getSession({ headers: new Headers({ cookie, host }) });

    expect(current?.user.email).toBe("a@example.com");
  });

  it("rechaza otro origen, también si es otro proyecto de vercel.app", async () => {
    const response = await signInFrom(preview.VERCEL_URL, "https://otra.vercel.app");
    expect(response.status).toBe(403);
  });

  it("BETTER_AUTH_URL manda y fuera de Preview no se deduce nada", () => {
    expect(getBaseURL({ ...preview, BETTER_AUTH_URL: "https://fija.example" })).toBe(
      "https://fija.example",
    );
    expect(getBaseURL({ ...preview, VERCEL_ENV: "production" })).toBe("");
  });
});
