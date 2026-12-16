import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getAdminProductById,
  getAdminProducts,
  getAdminProductsPage,
  getAdminSummary,
  type AdminProductView,
} from "./admin-products";
import type { AdminProductFilters } from "./admin-product-filters";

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

describe("getAdminProductsPage (EH-71)", () => {
  const defaults: AdminProductFilters = {
    query: undefined,
    category: undefined,
    status: undefined,
    sort: "recent",
    page: 1,
  };

  type Call = { where?: SQL; orderBy?: SQL[]; limit?: number; offset?: number };

  /** Cada `select()` devuelve la siguiente respuesta, y las llamadas de cada consulta quedan anotadas. */
  function queue(...results: unknown[]) {
    const calls: Call[] = [];
    for (const result of results) {
      const call: Call = {};
      calls.push(call);
      const chain: Record<string, unknown> = {
        from: () => chain,
        where: (condition: SQL) => ((call.where = condition), chain),
        orderBy: (...order: SQL[]) => ((call.orderBy = order), chain),
        limit: (n: number) => ((call.limit = n), chain),
        offset: (n: number) => ((call.offset = n), chain),
        then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          Promise.resolve(result).then(resolve, reject),
      };
      select.mockReturnValueOnce(chain);
    }
    return calls;
  }

  const row = (id: string) => ({
    id,
    title: `Producto ${id}`,
    priceCents: 1000,
    stock: 3,
    imageUrl: "/images/products/fallback.svg",
    category: "hilos" as const,
    published: true,
    createdAt: new Date("2026-12-01T00:00:00Z"),
    updatedAt: new Date("2026-12-02T00:00:00Z"),
  });

  beforeEach(() => {
    select.mockReset();
    requireAdmin.mockReset();
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  });

  it("sin filtros no filtra por nada: devuelve publicados y ocultos", async () => {
    const [count, list] = queue([{ total: 2 }], [row("a"), row("b")]);

    const page = await getAdminProductsPage(defaults);

    expect(page).toMatchObject({ total: 2, page: 1, pageCount: 1 });
    expect(page.items).toHaveLength(2);
    expect(count.where).toBeUndefined();
    expect(list.where).toBeUndefined();
  });

  it("no trae la descripci\u00f3n (puede ser larga y la lista no la muestra)", async () => {
    queue([{ total: 1 }], [row("a")]);

    await getAdminProductsPage(defaults);

    const columns = Object.keys(select.mock.calls[1][0]);
    expect(columns).not.toContain("description");
    expect(columns).toEqual(expect.arrayContaining(["published", "createdAt", "stock"]));
  });

  it("busca por nombre, sin distinguir may\u00fasculas y escapando los comodines", async () => {
    const [count, list] = queue([{ total: 1 }], [row("a")]);

    await getAdminProductsPage({ ...defaults, query: "100%_lana" });

    const { sql, params } = toSql(list.where as SQL);
    expect(sql).toBe('"products"."title" ilike $1');
    expect(params).toEqual(["%100\\%\\_lana%"]);
    // El total cuenta con las mismas condiciones que la lista.
    expect(toSql(count.where as SQL)).toEqual(toSql(list.where as SQL));
  });

  it("filtra por categor\u00eda y por estado, combinados con la b\u00fasqueda", async () => {
    const [, list] = queue([{ total: 1 }], [row("a")]);

    await getAdminProductsPage({
      ...defaults,
      query: "lana",
      category: "lanas",
      status: "hidden",
    });

    const { sql, params } = toSql(list.where as SQL);
    expect(sql).toBe(
      '("products"."title" ilike $1 and "products"."category" = $2 and "products"."published" = $3)',
    );
    expect(params).toEqual(["%lana%", "lanas", false]);
  });

  it("el estado 'publicados' filtra published = true", async () => {
    const [, list] = queue([{ total: 1 }], [row("a")]);

    await getAdminProductsPage({ ...defaults, status: "published" });

    expect(toSql(list.where as SQL).params).toEqual([true]);
  });

  it.each([
    ["recent", ['"products"."created_at" desc', '"products"."title" asc', '"products"."id" asc']],
    ["name", ['"products"."title" asc', '"products"."id" asc']],
    ["stock-asc", ['"products"."stock" asc', '"products"."title" asc', '"products"."id" asc']],
  ] as const)(
    "ordena por %s y desempata por id (paginaci\u00f3n estable)",
    async (sort, expected) => {
      const [, list] = queue([{ total: 1 }], [row("a")]);

      await getAdminProductsPage({ ...defaults, sort });

      expect((list.orderBy ?? []).map((order) => toSql(order).sql)).toEqual(expected);
    },
  );

  it("pagina de a 20 con el desplazamiento de la p\u00e1gina pedida", async () => {
    const [, list] = queue([{ total: 45 }], [row("a")]);

    const page = await getAdminProductsPage({ ...defaults, page: 3 });

    expect(page).toMatchObject({ total: 45, page: 3, pageCount: 3 });
    expect(list.limit).toBe(20);
    expect(list.offset).toBe(40);
  });

  it("20 productos justos son una sola p\u00e1gina; 21 son dos", async () => {
    queue([{ total: 20 }], [row("a")]);
    expect((await getAdminProductsPage(defaults)).pageCount).toBe(1);

    queue([{ total: 21 }], [row("a")]);
    expect((await getAdminProductsPage(defaults)).pageCount).toBe(2);
  });

  it("una p\u00e1gina que se pasa del final devuelve la \u00faltima", async () => {
    const [, list] = queue([{ total: 45 }], [row("a")]);

    const page = await getAdminProductsPage({ ...defaults, page: 99 });

    expect(page.page).toBe(3);
    expect(list.offset).toBe(40);
  });

  it("sin resultados no hace la segunda consulta y devuelve una p\u00e1gina vac\u00eda", async () => {
    queue([{ total: 0 }]);

    expect(await getAdminProductsPage({ ...defaults, query: "nada" })).toEqual({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    });
    expect(select).toHaveBeenCalledTimes(1);
  });

  // EH-67: el layout del panel no protege las consultas; esta tiene que verificar por su cuenta.
  it("exige una administradora antes de consultar la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));

    await expect(getAdminProductsPage(defaults)).rejects.toThrow("NEXT_NOT_FOUND");
    expect(select).not.toHaveBeenCalled();
  });
});

describe("getAdminProductById (EH-73)", () => {
  beforeEach(() => {
    select.mockReset();
    requireAdmin.mockReset();
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  });

  const byId = (rows: unknown[]) => {
    const chain = {
      from: () => chain,
      where: () => chain,
      limit: () => Promise.resolve(rows),
    };
    select.mockReturnValueOnce(chain);
  };

  it("devuelve el producto, publicado u oculto", async () => {
    byId([hidden]);
    expect(await getAdminProductById("b")).toEqual(hidden);
  });

  it("devuelve null si el id no existe", async () => {
    byId([]);
    expect(await getAdminProductById("nada")).toBeNull();
  });

  it("verifica la sesión de administradora antes de consultar la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(getAdminProductById("a")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(select).not.toHaveBeenCalled();
  });
});
