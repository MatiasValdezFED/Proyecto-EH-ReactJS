import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const requireAdmin = vi.fn();
const revalidatePath = vi.fn();
const update = vi.fn();
const select = vi.fn();
const set = vi.fn();
const where = vi.fn();
const returning = vi.fn();
const deleteFrom = vi.fn();
const deleteProductImage = vi.fn();
const limit = vi.fn();

vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/images/storage", () => ({
  deleteProductImage: (...args: unknown[]) => deleteProductImage(...args),
}));
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));
vi.mock("@/db", () => ({
  db: {
    update: (...args: unknown[]) => update(...args),
    select: (...args: unknown[]) => select(...args),
    delete: (...args: unknown[]) => deleteFrom(...args),
  },
}));

import { adjustStock, deleteProduct, setProductPublished } from "./actions";

const dialect = new PgDialect();
const renderStock = () => {
  const [{ stock }] = set.mock.calls[0] as [{ stock: SQL }];
  return dialect.sqlToQuery(stock);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  returning.mockResolvedValue([{ stock: 7 }]);
  where.mockReturnValue({ returning });
  set.mockReturnValue({ where });
  update.mockReturnValue({ set });
  // delete().where().returning() y select().from().where().limit()
  deleteFrom.mockReturnValue({ where: () => ({ returning }) });
  limit.mockResolvedValue([]);
  select.mockReturnValue({ from: () => ({ where: () => ({ limit }) }) });
  deleteProductImage.mockResolvedValue(undefined);
});

describe("adjustStock (EH-73)", () => {
  it("rechaza a un no-admin: no toca la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(adjustStock({ id: "a", change: { kind: "delta", delta: 1 } })).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
    expect(update).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rechaza datos inválidos aunque el cliente los haya dejado pasar", async () => {
    for (const input of [
      null,
      {},
      { id: "a" },
      { id: "a", change: { kind: "delta", delta: 0 } },
      { id: "a", change: { kind: "delta", delta: 0.5 } },
      { id: "a", change: { kind: "delta", delta: 100000 } },
      { id: "a", change: { kind: "set", value: -1 } },
      { id: "", change: { kind: "set", value: 3 } },
      { id: "a", change: { kind: "otra", value: 3 } },
    ]) {
      expect(await adjustStock(input), JSON.stringify(input)).toMatchObject({ ok: false });
    }
    expect(update).not.toHaveBeenCalled();
  });

  it("suma o resta en la base, relativo al stock actual: no lee y vuelve a escribir", async () => {
    await expect(adjustStock({ id: "a", change: { kind: "delta", delta: -1 } })).resolves.toEqual({
      ok: true,
      stock: 7,
    });

    // Una sola sentencia UPDATE ... RETURNING; ninguna lectura previa.
    expect(select).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
    const { sql, params } = renderStock();
    // `stock = GREATEST(0, LEAST(tope, stock + delta))`: se calcula con el valor que hay en la base.
    expect(sql).toMatch(/GREATEST\(0, LEAST\(\$1, "products"\."stock" \+ \$2\)\)/i);
    expect(params).toEqual([100000, -1]);
  });

  it("el stock nunca queda negativo: el piso en 0 se aplica en la base", async () => {
    await adjustStock({ id: "a", change: { kind: "delta", delta: -1000 } });
    const { sql } = renderStock();
    expect(sql).toMatch(/GREATEST\(0,/i);
  });

  it("varios ajustes simultáneos son sentencias independientes, cada una relativa a la columna", async () => {
    await Promise.all([
      adjustStock({ id: "a", change: { kind: "delta", delta: 1 } }),
      adjustStock({ id: "a", change: { kind: "delta", delta: 1 } }),
      adjustStock({ id: "a", change: { kind: "delta", delta: -2 } }),
    ]);
    expect(update).toHaveBeenCalledTimes(3);
    expect(select).not.toHaveBeenCalled();
    const statements = (set.mock.calls as [{ stock: SQL }][]).map(([{ stock }]) =>
      dialect.sqlToQuery(stock),
    );
    expect(statements.map((statement) => statement.params[1])).toEqual([1, 1, -2]);
    for (const { sql } of statements) expect(sql).toContain('"products"."stock" +');
  });

  it("fija un valor escrito en el campo", async () => {
    returning.mockResolvedValue([{ stock: 12 }]);
    await expect(adjustStock({ id: "a", change: { kind: "set", value: 12 } })).resolves.toEqual({
      ok: true,
      stock: 12,
    });
    const { sql, params } = renderStock();
    expect(sql).toBe("$1");
    expect(params).toEqual([12]);
  });

  it("refresca la tienda, el producto y la lista tras ajustar", async () => {
    await adjustStock({ id: "abc", change: { kind: "delta", delta: 1 } });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/category/[category]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/item/abc");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/productos");
  });

  it("avisa si el producto ya no existe y no refresca nada", async () => {
    returning.mockResolvedValue([]);
    const result = await adjustStock({ id: "nada", change: { kind: "delta", delta: 1 } });
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("ya no existe") });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("avisa con un mensaje claro si falla la base", async () => {
    returning.mockRejectedValue(new Error("db caída"));
    const result = await adjustStock({ id: "a", change: { kind: "delta", delta: 1 } });
    expect(result).toMatchObject({ ok: false, message: expect.stringContaining("No pudimos") });
  });
});

describe("setProductPublished (EH-74)", () => {
  beforeEach(() => {
    returning.mockResolvedValue([{ published: false }]);
  });

  it("rechaza a un no-admin: no toca la base", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(setProductPublished({ id: "a", published: false })).rejects.toThrow(
      "NEXT_HTTP_ERROR_FALLBACK;404",
    );
    expect(update).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rechaza datos inválidos", async () => {
    for (const input of [
      null,
      {},
      { id: "a" },
      { id: "", published: true },
      { id: "a", published: "no" },
    ]) {
      expect(await setProductPublished(input), JSON.stringify(input)).toMatchObject({ ok: false });
    }
    expect(update).not.toHaveBeenCalled();
  });

  it("oculta el producto y refresca la tienda al instante", async () => {
    await expect(setProductPublished({ id: "abc", published: false })).resolves.toEqual({
      ok: true,
      published: false,
    });
    expect(set).toHaveBeenCalledWith({ published: false });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/category/[category]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/item/abc");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/productos");
  });

  it("lo vuelve a mostrar", async () => {
    returning.mockResolvedValue([{ published: true }]);
    await expect(setProductPublished({ id: "abc", published: true })).resolves.toEqual({
      ok: true,
      published: true,
    });
    expect(set).toHaveBeenCalledWith({ published: true });
  });

  it("avisa si el producto ya no existe y si falla la base", async () => {
    returning.mockResolvedValue([]);
    expect(await setProductPublished({ id: "a", published: true })).toMatchObject({
      ok: false,
      message: expect.stringContaining("ya no existe"),
    });
    returning.mockRejectedValue(new Error("db caída"));
    expect(await setProductPublished({ id: "a", published: true })).toMatchObject({ ok: false });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("deleteProduct (EH-74)", () => {
  const foreignKeyError = () => Object.assign(new Error("violates foreign key"), { code: "23503" });
  beforeEach(() => {
    returning.mockResolvedValue([
      { imageUrl: "https://x.public.blob.vercel-storage.com/products/a.png" },
    ]);
  });

  it("rechaza a un no-admin: no borra nada", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(deleteProduct({ id: "a" })).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(deleteFrom).not.toHaveBeenCalled();
    expect(deleteProductImage).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rechaza datos inválidos sin tocar la base", async () => {
    for (const input of [null, {}, { id: "" }, { id: 3 }]) {
      expect(await deleteProduct(input), JSON.stringify(input)).toMatchObject({ ok: false });
    }
    expect(deleteFrom).not.toHaveBeenCalled();
  });

  it("elimina un producto sin pedidos, borra su foto y refresca la tienda y el panel", async () => {
    await expect(deleteProduct({ id: "abc" })).resolves.toEqual({ ok: true });
    expect(deleteProductImage).toHaveBeenCalledWith(
      "https://x.public.blob.vercel-storage.com/products/a.png",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(revalidatePath).toHaveBeenCalledWith("/item/abc");
    expect(revalidatePath).toHaveBeenCalledWith("/admin/productos");
  });

  it("con pedidos la clave foránea lo rechaza: no se borra nada y se ofrece ocultarlo", async () => {
    returning.mockRejectedValue(foreignKeyError());
    const result = await deleteProduct({ id: "abc" });
    expect(result).toMatchObject({
      ok: false,
      reason: "has-orders",
      message: expect.stringContaining("ocultarlo"),
    });
    // Ni la foto ni la tienda se tocan.
    expect(deleteProductImage).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("reconoce la violación de clave foránea aunque Drizzle la envuelva", async () => {
    returning.mockRejectedValue(new Error("Failed query", { cause: foreignKeyError() }));
    expect(await deleteProduct({ id: "abc" })).toMatchObject({ ok: false, reason: "has-orders" });
  });

  it("otro error de la base no se confunde con 'tiene pedidos'", async () => {
    returning.mockRejectedValue(new Error("db caída"));
    expect(await deleteProduct({ id: "abc" })).toMatchObject({ ok: false, reason: "error" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("avisa si el producto ya no existe", async () => {
    returning.mockResolvedValue([]);
    expect(await deleteProduct({ id: "abc" })).toMatchObject({
      ok: false,
      reason: "error",
      message: expect.stringContaining("ya no existe"),
    });
  });

  it("no borra la foto si otro producto la usa", async () => {
    limit.mockResolvedValue([{ id: "otro" }]);
    await expect(deleteProduct({ id: "abc" })).resolves.toEqual({ ok: true });
    expect(deleteProductImage).not.toHaveBeenCalled();
  });

  it("si falla el borrado de la foto, el producto igual quedó eliminado", async () => {
    deleteProductImage.mockRejectedValue(new Error("blob caído"));
    await expect(deleteProduct({ id: "abc" })).resolves.toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/productos");
  });
});
