import { describe, expect, it } from "vitest";
import {
  clearLoginFailures,
  getLoginLockSeconds,
  LOGIN_LOCK_SECONDS,
  LOGIN_MAX_FAILURES,
  recordLoginFailure,
  throttleKey,
  type ThrottleAdapter,
} from "./login-throttle";

/** Adaptador en memoria con la forma que usa la librería (`findOne`, `create`, `update`, `delete`). */
function memoryThrottleAdapter() {
  const rows = new Map<string, { key: string; count: number; lastRequest: number }>();
  const adapter: ThrottleAdapter = {
    findOne: async <T>({ where }: { where: { value: string }[] }) =>
      (rows.get(where[0].value) as T | undefined) ?? null,
    create: async ({ data }) => {
      rows.set(data.key as string, data as never);
    },
    update: async ({ where, update }) => {
      rows.set(where[0].value, { ...rows.get(where[0].value)!, ...update } as never);
    },
    delete: async ({ where }) => {
      rows.delete(where[0].value);
    },
  };
  return { adapter, rows };
}

const T0 = 1_000_000_000_000;

describe("login-throttle", () => {
  it("la clave no contiene el email y no distingue mayúsculas ni espacios", async () => {
    const key = await throttleKey("  Duena@Example.com ");
    expect(key).toBe(await throttleKey("duena@example.com"));
    expect(key).not.toContain("duena");
    expect(key).toMatch(/^login-fail:[0-9a-f]{64}$/);
  });

  it("no bloquea hasta llegar al máximo de fallos", async () => {
    const { adapter } = memoryThrottleAdapter();
    for (let i = 0; i < LOGIN_MAX_FAILURES - 1; i++)
      await recordLoginFailure(adapter, "a@b.co", T0);
    expect(await getLoginLockSeconds(adapter, "a@b.co", T0)).toBeNull();

    await recordLoginFailure(adapter, "a@b.co", T0);
    expect(await getLoginLockSeconds(adapter, "a@b.co", T0)).toBe(LOGIN_LOCK_SECONDS);
  });

  it("el bloqueo se levanta al pasar la duración desde el último fallo", async () => {
    const { adapter } = memoryThrottleAdapter();
    for (let i = 0; i < LOGIN_MAX_FAILURES; i++) await recordLoginFailure(adapter, "a@b.co", T0);

    expect(await getLoginLockSeconds(adapter, "a@b.co", T0 + 60_000)).toBe(LOGIN_LOCK_SECONDS - 60);
    expect(await getLoginLockSeconds(adapter, "a@b.co", T0 + LOGIN_LOCK_SECONDS * 1000)).toBeNull();
  });

  it("un fallo después de vencido el plazo vuelve a contar desde 1", async () => {
    const { adapter, rows } = memoryThrottleAdapter();
    for (let i = 0; i < LOGIN_MAX_FAILURES; i++) await recordLoginFailure(adapter, "a@b.co", T0);

    await recordLoginFailure(adapter, "a@b.co", T0 + (LOGIN_LOCK_SECONDS + 1) * 1000);

    expect([...rows.values()][0].count).toBe(1);
  });

  it("cada email cuenta por separado y un ingreso correcto limpia el contador", async () => {
    const { adapter, rows } = memoryThrottleAdapter();
    for (let i = 0; i < LOGIN_MAX_FAILURES; i++) await recordLoginFailure(adapter, "a@b.co", T0);

    expect(await getLoginLockSeconds(adapter, "otra@b.co", T0)).toBeNull();

    await clearLoginFailures(adapter, "a@b.co");
    expect(rows.size).toBe(0);
    expect(await getLoginLockSeconds(adapter, "a@b.co", T0)).toBeNull();
  });
});
