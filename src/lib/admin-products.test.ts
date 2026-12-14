import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAdminProducts, getAdminSummary, type AdminProductView } from "./admin-products";

const select = vi.fn();
const requireAdmin = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/db", () => ({ db: { select: (...args: unknown[]) => select(...args) } }));

const dialect = new PgDialect();
const toSql = (fragment: SQL) => dialect.sqlToQuery(fragment);

function query(result: unknown[]) {
  const calls: { where?: unknown; orderBy?: SQL[]; columns?: Record<string, unknown> } = {};
  const chain = {
    from: () => chain,
    where: (condition: unknown) => {
      calls.where = condition;
      return chain;
    },
    orderBy: (...order: SQL[]) => {
      calls.orderBy = order;
      return Promise.resolve(result);
    },
  };
  return { chain, calls };
}

const base = {
  description: "",
  priceCents: 1000,
  stock: 2,
  imageUrl: "/images/products/fallback.svg",
  category: "hilos" as const,
  createdAt: new Date("2026-12-01T00:00:00Z"),
  updatedAt: new Date("2026-12-02T00:00:00Z"),
};
const visible: AdminProductView = { ...base, id: "a", title: "Hilo", published: true };
const hidden: AdminProductView = { ...base, id: "b", title: "Lana", published: false };

describe("getAdminProducts (EH-70)", () => {
  beforeEach(() => {
    select.mockReset();
    requireAdmin.mockReset();
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  });

  it("devuelve todos los productos, publicados y ocultos", async () => {
    const { chain } = query([visible, hidden]);
    select.mockReturnValueOnce(chain);

    expect(await getAdminProducts()).toEqual([visible, hidden]);
  });

  it("no filtra por estado", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getAdminProducts();

    expect(calls.where).toBeUndefined();
  });

  it("trae el estado y las fechas, y ordena por los más recientes", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getAdminProducts();

    expect(Object.keys(select.mock.calls[0][0])).toEqual(
      expect.arrayContaining(["published", "createdAt", "updatedAt"]),
    );
    expect((calls.orderBy ?? []).map((order) => toSql(order).sql)).toEqual([
      '"products"."created_at" desc',
      '"products"."title" asc',
    ]);
  });

  // EH-67: el layout del panel no protege las consultas; esta tiene que verificar por su cuenta.
  it("exige una administradora antes de consultar la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(getAdminProducts()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(select).not.toHaveBeenCalled();
  });
});

describe("getAdminSummary (EH-68)", () => {
  // `select(...).from(...)` se resuelve sin `where` ni `orderBy`: alcanza con que `from` devuelva las filas.
  const rows = (result: unknown[]) => ({ from: () => Promise.resolve(result) });

  beforeEach(() => {
    select.mockReset();
    requireAdmin.mockReset();
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  });

  it("cuenta todos los productos, publicados y ocultos", async () => {
    select.mockReturnValueOnce(
      rows([
        { published: true, stock: 20 },
        { published: true, stock: 0 },
        { published: false, stock: 3 },
      ]),
    );

    expect(await getAdminSummary()).toEqual({
      total: 3,
      published: 2,
      hidden: 1,
      outOfStock: 1,
      lowStock: 1,
    });
  });

  it("trae solo el estado y el stock, no los datos completos", async () => {
    select.mockReturnValueOnce(rows([]));

    await getAdminSummary();

    expect(Object.keys(select.mock.calls[0][0]).sort()).toEqual(["published", "stock"]);
  });

  it("exige una administradora antes de consultar la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(getAdminSummary()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(select).not.toHaveBeenCalled();
  });
});
