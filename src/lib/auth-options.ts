import { admin } from "better-auth/plugins/admin";
import { nextCookies } from "better-auth/next-js";
import type { BetterAuthOptions } from "better-auth";
import { DEFAULT_USER_ROLE, USER_ROLES } from "@/lib/roles";

/**
 * Configuración de Better Auth, separada de `auth.ts` para poder probarla sin la base de datos:
 * `auth.ts` le pasa el adaptador de Drizzle y los tests uno en memoria.
 */

/** Duración de la sesión: 7 días desde el último uso (la cookie y la fila de `session` vencen juntas). */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/** Cada cuánto se renueva el vencimiento mientras la persona sigue usando el sitio: 1 vez por día. */
export const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24;

type Env = Record<string, string | undefined>;

/** Google es opcional: los Preview Deployments no tienen sus variables y el sitio debe seguir andando. */
export function getSocialProviders(env: Env): BetterAuthOptions["socialProviders"] {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return {};
  return { google: { clientId, clientSecret } };
}

export function buildAuthOptions(
  database: NonNullable<BetterAuthOptions["database"]>,
  env: Env = process.env,
) {
  const isProduction = env.NODE_ENV === "production";

  return {
    // Se leen acá y no solo del entorno: así `BETTER_AUTH_URL`/`BETTER_AUTH_SECRET` quedan explícitas.
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database,
    // La dueña la crea un script (EH-65) y los clientes entran con Google: no hay registro público.
    emailAndPassword: { enabled: true, disableSignUp: true },
    socialProviders: getSocialProviders(env),
    session: {
      expiresIn: SESSION_MAX_AGE_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
      // Sin `cookieCache`: cada `getSession()` lee la sesión y el rol de la base, así que bajar a un
      // admin o banear a alguien tiene efecto de inmediato.
    },
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: { httpOnly: true, secure: isProduction, sameSite: "lax" },
    },
    // En serverless la memoria no se comparte entre instancias: los contadores van a la tabla
    // `rate_limit`. Se activa también fuera de producción para poder probarlo contra `dev`.
    rateLimit: { enabled: true, storage: "database" },
    plugins: [
      admin({
        defaultRole: DEFAULT_USER_ROLE,
        adminRoles: ["admin" satisfies (typeof USER_ROLES)[number]],
      }),
      // Debe ir último: deja que las Server Actions escriban las cookies de sesión.
      nextCookies(),
    ],
  } satisfies BetterAuthOptions;
}
