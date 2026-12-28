import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOrder } from "./actions";

const transaction = vi.fn();
vi.mock("@/db", () => ({ dbPool: { transaction: (...args: unknown[]) => transaction(...args) } }));

const dialect = new PgDialect();
const PRODUCT_ID = "b8f7ad3e-5d0e-4b6e-9d7a-0c8a6f6f4a11";
const input = {
  firstName: "Ana",
  lastName: "Pérez",
  phone: "1155550000",
  email: "ana@example.com",
  confirmEmail: "ana@example.com",
  items: [{ productId: PRODUCT_ID, quantity: 1 }],
};

/** Doble de la transacción: `select` devuelve `rows` y guarda la condición `where` que se le pidió. */
function fakeTransaction(rows: unknown[]) {
  const seen: { where?: SQL } = {};
  const select = {
    from: () => select,
    where: (condition: SQL) => {
      seen.where = condition;
      return select;
    },
    orderBy: () => select,
    for: () => Promise.resolve(rows),
  };
  const tx = { select: () => select };
  transaction.mockImplementation((callback: (tx: unknown) => unknown) => callback(tx));
  return seen;
}

describe("createOrder y productos ocultos (EH-70)", () => {
  beforeEach(() => {
    transaction.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("solo lee productos publicados al armar la orden", async () => {
    const seen = fakeTransaction([]);

    await createOrder(input);

    const { sql, params } = dialect.sqlToQuery(seen.where as SQL);
    expect(sql).toContain('"products"."published" = $2');
    expect(params).toEqual([PRODUCT_ID, true]);
  });

  it("rechaza un producto oculto con el mismo aviso que uno inexistente", async () => {
    // La base no devuelve el producto oculto: para el servidor es como si no existiera.
    fakeTransaction([]);

    expect(await createOrder(input)).toEqual({
      ok: false,
      message: "Uno de los productos de tu carrito ya no está disponible.",
      unavailableProductId: PRODUCT_ID,
    });
  });
});

describe("createOrder: los logs no llevan datos personales (EH-77)", () => {
  it("un error de la base se registra sin los valores de la consulta (nombre, teléfono, email)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    // Así llega el error de Drizzle: el `message` y `params` traen los datos del cliente.
    transaction.mockRejectedValue(
      Object.assign(
        new Error(
          "Failed query: insert into orders (...) values ($1, $2, $3, $4)\nparams: Ana,Pérez,1155550000,ana@example.com",
        ),
        {
          name: "DrizzleQueryError",
          params: ["Ana", "Pérez", "1155550000", "ana@example.com"],
          cause: Object.assign(new Error("connection terminated"), { code: "08006" }),
        },
      ),
    );

    const result = await createOrder(input);

    // El cliente ve un mensaje genérico, sin detalles.
    expect(result).toMatchObject({ ok: false });
    expect(JSON.stringify(result)).not.toContain("ana@example.com");
    // Y en los logs queda solo el tipo y el código.
    expect(log).toHaveBeenCalledTimes(1);
    const logged = JSON.stringify(log.mock.calls[0]);
    for (const secret of ["Ana", "Pérez", "1155550000", "ana@example.com", "Failed query"]) {
      expect(logged, `el log incluye "${secret}"`).not.toContain(secret);
    }
    expect(logged).toContain("08006");
  });
});
