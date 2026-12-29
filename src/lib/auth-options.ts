import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { nextCookies } from "better-auth/next-js";
import type { BetterAuthOptions } from "better-auth";
import {
  clearLoginFailures,
  getLoginLockSeconds,
  LOGIN_LOCK_SECONDS,
  recordLoginFailure,
  type ThrottleAdapter,
} from "@/lib/login-throttle";
import { TOO_MANY_ATTEMPTS_MESSAGE } from "@/lib/login-messages";
import { DEFAULT_USER_ROLE, USER_ROLES } from "@/lib/roles";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
} from "@/lib/validation/admin-credentials";

/**
 * Configuración de Better Auth, separada de `auth.ts` para poder probarla sin la base de datos:
 * `auth.ts` le pasa el adaptador de Drizzle y los tests uno en memoria.
 */

/** Duración de la sesión: 7 días desde el último uso (la cookie y la fila de `session` vencen juntas). */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/** Cada cuánto se renueva el vencimiento mientras la persona sigue usando el sitio: 1 vez por día. */
export const SESSION_UPDATE_AGE_SECONDS = 60 * 60 * 24;

/** Intentos de ingreso por IP en la ventana (cuentan todos, no solo los fallidos). */
export const SIGN_IN_MAX_PER_IP = 10;

/** Ventana del límite por IP: el mismo tiempo que dura el bloqueo por email. */
export const SIGN_IN_WINDOW_SECONDS = LOGIN_LOCK_SECONDS;

const SIGN_IN_PATH = "/sign-in/email";

type Env = Record<string, string | undefined>;

function emailFrom(body: unknown): string | null {
  const email = (body as { email?: unknown } | null | undefined)?.email;
  return typeof email === "string" && email.trim() !== "" ? email : null;
}

/** `true` si están las dos variables de Google: sin ellas el ingreso con Google queda desactivado. */
export function isGoogleConfigured(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

/** Google es opcional: los Preview Deployments no tienen sus variables y el sitio debe seguir andando. */
export function getSocialProviders(env: Env): BetterAuthOptions["socialProviders"] {
  if (!isGoogleConfigured(env)) return {};
  return { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET! } };
}

/**
 * URL base de la autenticación. Manda `BETTER_AUTH_URL`. Cada Preview Deployment tiene su propia
 * dirección, así que ahí se puede dejar sin definir: se aceptan solo las dos que Vercel le da a ese
 * despliegue (la propia y la de la rama), sin comodines.
 */
export function getBaseURL(env: Env): BetterAuthOptions["baseURL"] {
  if (env.BETTER_AUTH_URL || env.VERCEL_ENV !== "preview" || !env.VERCEL_URL) {
    return env.BETTER_AUTH_URL;
  }
  const allowedHosts = [env.VERCEL_URL, env.VERCEL_BRANCH_URL].filter((host) => host !== undefined);
  return { allowedHosts, protocol: "https", fallback: `https://${env.VERCEL_URL}` };
}

export function buildAuthOptions(
  database: NonNullable<BetterAuthOptions["database"]>,
  env: Env = process.env,
) {
  const isProduction = env.NODE_ENV === "production";

  return {
    // Se leen acá y no solo del entorno: así `BETTER_AUTH_URL`/`BETTER_AUTH_SECRET` quedan explícitas.
    baseURL: getBaseURL(env),
    secret: env.BETTER_AUTH_SECRET,
    database,
    // La dueña la crea un script (EH-65) y los clientes entran con Google: no hay registro público.
    // El largo de la contraseña lo exige el servidor también al cambiarla (EH-68): el mismo mínimo que
    // el script de creación. El ingreso no lo comprueba, así que no afecta a cuentas ya creadas.
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: ADMIN_PASSWORD_MIN_LENGTH,
      maxPasswordLength: ADMIN_PASSWORD_MAX_LENGTH,
    },
    socialProviders: getSocialProviders(env),
    // Sin vinculación automática por email (EH-66): por defecto, un Google con el mismo email que una
    // cuenta existente se vincularía a ella y entraría con su rol. Así, quien llegue con el email de la
    // administradora no obtiene su cuenta ni su rol: el ingreso falla ("account not linked"). Los
    // clientes que ya entraron con Google siguen entrando, porque su cuenta de Google ya está vinculada.
    account: { accountLinking: { enabled: false } },
    session: {
      expiresIn: SESSION_MAX_AGE_SECONDS,
      updateAge: SESSION_UPDATE_AGE_SECONDS,
      // Sin `cookieCache`: cada `getSession()` lee la sesión y el rol de la base, así que bajar a un
      // admin o banear a alguien tiene efecto de inmediato.
    },
    advanced: {
      // Comprobación de origen y de CSRF explícitas (EH-77): por defecto Better Auth las apaga cuando
      // `NODE_ENV` es `test`, y así los tests no verían nunca un rechazo. Con `false` están activas
      // en todos los entornos: un POST con `Origin` de otro sitio, o un `callbackURL` fuera de los
      // orígenes de confianza (`baseURL`), se rechaza con 403.
      disableOriginCheck: false,
      disableCSRFCheck: false,
      useSecureCookies: isProduction,
      defaultCookieAttributes: { httpOnly: true, secure: isProduction, sameSite: "lax" },
    },
    // En serverless la memoria no se comparte entre instancias: los contadores van a la tabla
    // `rate_limit`. Se activa también fuera de producción para poder probarlo contra `dev`.
    rateLimit: {
      enabled: true,
      storage: "database",
      // Por IP: reemplaza el tope por defecto del ingreso (3 cada 10 segundos) por uno que dura lo
      // mismo que el bloqueo por email, para que cambiar de intervalo no sirva de atajo.
      customRules: {
        [SIGN_IN_PATH]: { window: SIGN_IN_WINDOW_SECONDS, max: SIGN_IN_MAX_PER_IP },
      },
    },
    // Por email: bloqueo temporal tras varios fallos seguidos (ver `login-throttle.ts`).
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== SIGN_IN_PATH) return;
        const email = emailFrom(ctx.body);
        if (!email) return;
        const adapter = ctx.context.adapter as unknown as ThrottleAdapter;
        const lockSeconds = await getLoginLockSeconds(adapter, email);
        if (lockSeconds !== null) {
          throw new APIError("TOO_MANY_REQUESTS", {
            message: TOO_MANY_ATTEMPTS_MESSAGE,
            code: "TOO_MANY_ATTEMPTS",
          });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== SIGN_IN_PATH) return;
        const email = emailFrom(ctx.body);
        if (!email) return;
        const adapter = ctx.context.adapter as unknown as ThrottleAdapter;
        const returned = ctx.context.returned;
        if (returned instanceof APIError) {
          // El bloqueo en sí (429) no suma: ya está bloqueado.
          if (returned.statusCode !== 429) await recordLoginFailure(adapter, email);
        } else {
          await clearLoginFailures(adapter, email);
        }
      }),
    },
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
