import { beforeEach, describe, expect, it, vi } from "vitest";
import { getOrderSummary } from "./order-summary";

const select = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: { select: (...args: unknown[]) => select(...args) } }));

/** Doble del constructor de consultas de Drizzle: cualquier cadena termina en `result`. */
function query(result: unknown[]) {
  const chain = {
    from: () => chain,
    where: () => chain,
    limit: () => Promise.resolve(result),
    orderBy: () => Promise.resolve(result),
  };
  return chain;
}

const ID = "0a1b2c3d-1111-4222-8333-444455556666";

describe("getOrderSummary", () => {
  beforeEach(() => select.mockReset());

  it("un id que no es UUID devuelve null sin consultar la base", async () => {
    for (const bad of ["no-es-uuid", "", "123", `${ID}x`, "' OR 1=1 --"]) {
      expect(await getOrderSummary(bad)).toBeNull();
    }
    expect(select).not.toHaveBeenCalled();
  });

  it("una orden inexistente devuelve null", async () => {
    select.mockReturnValueOnce(query([]));

    expect(await getOrderSummary(ID)).toBeNull();
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("arma el resumen con el subtotal de cada ítem y el nombre completo", async () => {
    select
      .mockReturnValueOnce(
        query([{ id: ID, firstName: "Ana", lastName: "Pérez", totalCents: 850000 }]),
      )
      .mockReturnValueOnce(
        query([
          { title: "Hilo rojo", unitPriceCents: 150000, quantity: 2 },
          { title: "Lana gris", unitPriceCents: 550000, quantity: 1 },
        ]),
      );

    expect(await getOrderSummary(ID)).toEqual({
      id: ID,
      customerName: "Ana Pérez",
      items: [
        { title: "Hilo rojo", quantity: 2, subtotalCents: 300000 },
        { title: "Lana gris", quantity: 1, subtotalCents: 550000 },
      ],
      totalCents: 850000,
    });
  });

  it("sin nombre ni apellido el nombre queda vacío", async () => {
    select
      .mockReturnValueOnce(query([{ id: ID, firstName: null, lastName: null, totalCents: 1000 }]))
      .mockReturnValueOnce(query([{ title: "Hilo", unitPriceCents: 1000, quantity: 1 }]));

    expect((await getOrderSummary(ID))?.customerName).toBe("");
  });

  it("con solo el apellido no deja espacios de más", async () => {
    select
      .mockReturnValueOnce(
        query([{ id: ID, firstName: null, lastName: "Pérez", totalCents: 1000 }]),
      )
      .mockReturnValueOnce(query([{ title: "Hilo", unitPriceCents: 1000, quantity: 1 }]));

    expect((await getOrderSummary(ID))?.customerName).toBe("Pérez");
  });
});
