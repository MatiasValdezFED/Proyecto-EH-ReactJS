import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FEATURED_PRODUCTS_LIMIT,
  getFeaturedProducts,
  getProductById,
  getProducts,
  getRelatedProducts,
  RELATED_PRODUCTS_LIMIT,
  type ProductView,
} from "./products";

const select = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: { select: (...args: unknown[]) => select(...args) } }));

const dialect = new PgDialect();
const toSql = (fragment: SQL) => dialect.sqlToQuery(fragment);

/** Doble del constructor de Drizzle: guarda cada paso de la cadena y termina en `result`. */
function query(result: unknown[]) {
  const calls: { where?: SQL; orderBy?: SQL[]; limit?: number } = {};
  const chain = {
    from: () => chain,
    where: (condition: SQL) => {
      calls.where = condition;
      return chain;
    },
    // Sin `limit` la consulta termina en `orderBy`: se puede esperar directamente (`await`).
    orderBy: (...order: SQL[]) => {
      calls.orderBy = order;
      return Object.assign(Promise.resolve(result), { limit: chain.limit });
    },
    limit: (limit: number) => {
      calls.limit = limit;
      return Promise.resolve(result);
    },
  };
  return { chain, calls };
}

const lana: ProductView = {
  id: "lana",
  title: "Lana fina",
  description: "Lana x 100 g",
  priceCents: 120000,
  stock: 3,
  imageUrl: "/images/products/lanas.svg",
  category: "lanas",
};

describe("getFeaturedProducts", () => {
  beforeEach(() => select.mockReset());

  it("devuelve lo que trae la base", async () => {
    const { chain } = query([lana]);
    select.mockReturnValueOnce(chain);

    expect(await getFeaturedProducts()).toEqual([lana]);
  });

  it("solo toma productos con stock", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getFeaturedProducts();

    const { sql, params } = toSql(calls.where as SQL);
    expect(sql).toContain('"stock" > $2');
    expect(params).toEqual([true, 0]);
  });

  it("excluye los productos ocultos (EH-70)", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getFeaturedProducts();

    expect(toSql(calls.where as SQL).sql).toContain('"products"."published" = $1');
  });

  it("ordena por los más recientes y desempata por título", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getFeaturedProducts();

    expect((calls.orderBy ?? []).map((order) => toSql(order).sql)).toEqual([
      '"products"."created_at" desc',
      '"products"."title" asc',
    ]);
  });

  it("limita a 4 por defecto y acepta otro tope", async () => {
    const first = query([]);
    select.mockReturnValueOnce(first.chain);
    await getFeaturedProducts();
    expect(first.calls.limit).toBe(FEATURED_PRODUCTS_LIMIT);
    expect(FEATURED_PRODUCTS_LIMIT).toBe(4);

    const second = query([]);
    select.mockReturnValueOnce(second.chain);
    await getFeaturedProducts(2);
    expect(second.calls.limit).toBe(2);
  });
});

describe("getRelatedProducts (EH-52)", () => {
  beforeEach(() => select.mockReset());

  const current = { id: "lana", category: "lanas" as const };

  it("devuelve lo que trae la base", async () => {
    const { chain } = query([lana]);
    select.mockReturnValueOnce(chain);

    expect(await getRelatedProducts(current)).toEqual([lana]);
  });

  it("filtra por la categoría del producto y excluye al producto actual", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getRelatedProducts(current);

    const { sql, params } = toSql(calls.where as SQL);
    expect(sql).toContain('"category" = $2');
    expect(sql).toContain('"id" <> $3');
    expect(params).toEqual([true, "lanas", "lana"]);
  });

  it("excluye los productos ocultos (EH-70)", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getRelatedProducts(current);

    expect(toSql(calls.where as SQL).sql).toContain('"products"."published" = $1');
  });

  it("ordena por los más recientes y desempata por título", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    await getRelatedProducts(current);

    expect((calls.orderBy ?? []).map((order) => toSql(order).sql)).toEqual([
      '"products"."created_at" desc',
      '"products"."title" asc',
    ]);
  });

  it("limita a 4 por defecto y acepta otro tope", async () => {
    const first = query([]);
    select.mockReturnValueOnce(first.chain);
    await getRelatedProducts(current);
    expect(RELATED_PRODUCTS_LIMIT).toBe(4);
    expect(first.calls.limit).toBe(4);

    const second = query([]);
    select.mockReturnValueOnce(second.chain);
    await getRelatedProducts(current, 2);
    expect(second.calls.limit).toBe(2);
  });

  it("sin otros productos en la categoría devuelve una lista vacía", async () => {
    const { chain } = query([]);
    select.mockReturnValueOnce(chain);

    expect(await getRelatedProducts(current)).toEqual([]);
  });
});

describe("getProducts (EH-70)", () => {
  beforeEach(() => select.mockReset());

  it("devuelve lo que trae la base", async () => {
    const { chain } = query([lana]);
    select.mockReturnValueOnce(chain);

    expect(await getProducts()).toEqual([lana]);
  });

  it("solo lista productos publicados, también al filtrar por categoría o por texto", async () => {
    for (const options of [{}, { category: "lanas" as const }, { query: "lana" }]) {
      const { chain, calls } = query([]);
      select.mockReturnValueOnce(chain);

      await getProducts(options);

      const { sql, params } = toSql(calls.where as SQL);
      expect(sql).toContain('"products"."published" = $1');
      expect(params[0]).toBe(true);
    }
  });
});

describe("getProductById (EH-70)", () => {
  beforeEach(() => select.mockReset());

  it("devuelve el producto publicado", async () => {
    const { chain } = query([lana]);
    select.mockReturnValueOnce(chain);

    expect(await getProductById("lana")).toEqual(lana);
  });

  it("busca solo entre los publicados: un producto oculto se comporta como inexistente", async () => {
    const { chain, calls } = query([]);
    select.mockReturnValueOnce(chain);

    expect(await getProductById("lana")).toBeNull();

    const { sql, params } = toSql(calls.where as SQL);
    expect(sql).toContain('"products"."published" = $1');
    expect(sql).toContain('"products"."id" = $2');
    expect(params).toEqual([true, "lana"]);
  });
});
