/**
 * Bloqueo temporal por email tras varios ingresos fallidos (EH-65).
 *
 * Complementa el límite por IP de Better Auth (`rateLimit` en `auth-options.ts`): una IP no
 * alcanza, porque quien adivina una contraseña puede cambiar de IP. Los contadores se guardan en la
 * tabla `rate_limit` (la misma del limitador por IP, con otra clave) y no en memoria: en serverless
 * la memoria no se comparte entre instancias.
 *
 * Cuenta igual para un email que existe y para uno que no, así que el bloqueo no revela cuáles
 * cuentas existen. Contrapartida: alguien puede bloquear 15 minutos a la dueña escribiendo su
 * email mal a propósito; se aceptó a cambio de frenar la adivinanza de contraseñas.
 */

/** Fallos seguidos que se toleran antes de bloquear. */
export const LOGIN_MAX_FAILURES = 5;

/** Duración del bloqueo, contada desde el último intento fallido. */
export const LOGIN_LOCK_SECONDS = 15 * 60;

/** Lo que se usa de `ctx.context.adapter` de Better Auth. */
export type ThrottleAdapter = {
  findOne: <T>(args: {
    model: string;
    where: { field: string; value: string }[];
  }) => Promise<T | null>;
  create: (args: { model: string; data: Record<string, unknown> }) => Promise<unknown>;
  update: (args: {
    model: string;
    where: { field: string; value: string }[];
    update: Record<string, unknown>;
  }) => Promise<unknown>;
  delete: (args: { model: string; where: { field: string; value: string }[] }) => Promise<unknown>;
};

type ThrottleRow = { key: string; count: number; lastRequest: number | string };

/** Clave de la fila: hash del email normalizado (no queda el email en la tabla ni hay claves largas). */
export async function throttleKey(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  const hex = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
  return `login-fail:${hex}`;
}

const where = (key: string) => [{ field: "key", value: key }];

async function readRow(adapter: ThrottleAdapter, key: string) {
  const row = await adapter.findOne<ThrottleRow>({ model: "rateLimit", where: where(key) });
  return row ? { count: row.count, lastRequest: Number(row.lastRequest) } : null;
}

/** Segundos que faltan para que se levante el bloqueo, o `null` si el email puede intentar. */
export async function getLoginLockSeconds(
  adapter: ThrottleAdapter,
  email: string,
  now = Date.now(),
): Promise<number | null> {
  const row = await readRow(adapter, await throttleKey(email));
  if (!row || row.count < LOGIN_MAX_FAILURES) return null;
  const remainingMs = row.lastRequest + LOGIN_LOCK_SECONDS * 1000 - now;
  return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : null;
}

/** Suma un fallo; si el último fue hace más que la duración del bloqueo, vuelve a contar desde 1. */
export async function recordLoginFailure(
  adapter: ThrottleAdapter,
  email: string,
  now = Date.now(),
): Promise<void> {
  const key = await throttleKey(email);
  const row = await readRow(adapter, key);
  if (!row) {
    await adapter.create({ model: "rateLimit", data: { key, count: 1, lastRequest: now } });
    return;
  }
  const expired = now - row.lastRequest > LOGIN_LOCK_SECONDS * 1000;
  await adapter.update({
    model: "rateLimit",
    where: where(key),
    update: { count: expired ? 1 : row.count + 1, lastRequest: now },
  });
}

/** Borra los fallos acumulados (tras un ingreso correcto). */
export async function clearLoginFailures(adapter: ThrottleAdapter, email: string): Promise<void> {
  const key = await throttleKey(email);
  if (await readRow(adapter, key)) await adapter.delete({ model: "rateLimit", where: where(key) });
}
