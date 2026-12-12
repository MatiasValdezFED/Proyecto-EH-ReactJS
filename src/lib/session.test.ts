import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_LOGIN_PATH, getSession, LOGIN_PATH, requireAdmin, requireUser } from "./session";

const getSessionApi = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: (...args: unknown[]) => getSessionApi(...args) } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie: "x=1" }) }));
// Igual que Next: `redirect` y `notFound` cortan el render lanzando una excepción.
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const sessionOf = (role: string | null | undefined) => ({
  session: { id: "s1" },
  user: { id: "u1", email: "ana@example.com", role },
});

beforeEach(() => {
  getSessionApi.mockReset();
});

describe("getSession", () => {
  it("devuelve null sin sesión y pasa los headers del pedido a la librería", async () => {
    getSessionApi.mockResolvedValue(null);

    await expect(getSession()).resolves.toBeNull();
    const { headers } = getSessionApi.mock.calls[0][0] as { headers: Headers };
    expect(headers.get("cookie")).toBe("x=1");
  });
});

describe("requireUser", () => {
  it("redirige al login sin sesión", async () => {
    getSessionApi.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow(`NEXT_REDIRECT:${LOGIN_PATH}`);
  });

  it("devuelve la sesión de un cliente", async () => {
    const session = sessionOf("customer");
    getSessionApi.mockResolvedValue(session);
    await expect(requireUser()).resolves.toBe(session);
  });
});

describe("requireAdmin", () => {
  it("redirige al login de la administradora sin sesión", async () => {
    getSessionApi.mockResolvedValue(null);
    await expect(requireAdmin()).rejects.toThrow(`NEXT_REDIRECT:${ADMIN_LOGIN_PATH}`);
  });

  it("un cliente no pasa: responde 404", async () => {
    getSessionApi.mockResolvedValue(sessionOf("customer"));
    await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it.each([null, undefined, "", "Admin", "superadmin"])(
    "un rol ausente o desconocido (%j) tampoco pasa",
    async (role) => {
      getSessionApi.mockResolvedValue(sessionOf(role));
      await expect(requireAdmin()).rejects.toThrow("NEXT_NOT_FOUND");
    },
  );

  it("deja pasar a la administradora", async () => {
    const session = sessionOf("admin");
    getSessionApi.mockResolvedValue(session);
    await expect(requireAdmin()).resolves.toBe(session);
  });
});
