import { describe, expect, it } from "vitest";
import { buildOrder, orderNumber, type OrderProduct } from "./orders";

const lana: OrderProduct = { id: "lana", title: "Lana fina 2-7", priceCents: 120000, stock: 5 };
const aguja: OrderProduct = { id: "aguja", title: "Aguja de tejer", priceCents: 45050, stock: 10 };

describe("buildOrder", () => {
  it("arma las líneas y el total con los precios de la base", () => {
    const result = buildOrder(
      [lana, aguja],
      [
        { productId: "lana", quantity: 2 },
        { productId: "aguja", quantity: 3 },
      ],
    );

    expect(result).toEqual({
      ok: true,
      lines: [
        { productId: "lana", title: "Lana fina 2-7", unitPriceCents: 120000, quantity: 2 },
        { productId: "aguja", title: "Aguja de tejer", unitPriceCents: 45050, quantity: 3 },
      ],
      totalCents: 2 * 120000 + 3 * 45050,
    });
  });

  it("ignora cualquier precio o título que traiga el cliente", () => {
    const tampered = [{ productId: "lana", quantity: 1, priceCents: 1, title: "Gratis" }];
    const result = buildOrder([lana], tampered);

    expect(result).toMatchObject({ ok: true, totalCents: 120000 });
    expect(result.ok && result.lines[0]).toEqual({
      productId: "lana",
      title: "Lana fina 2-7",
      unitPriceCents: 120000,
      quantity: 1,
    });
  });

  it("permite pedir exactamente el stock disponible", () => {
    expect(buildOrder([lana], [{ productId: "lana", quantity: 5 }])).toMatchObject({ ok: true });
  });

  it("devuelve OUT_OF_STOCK con el título cuando se pide más que el stock", () => {
    expect(buildOrder([lana], [{ productId: "lana", quantity: 6 }])).toEqual({
      ok: false,
      code: "OUT_OF_STOCK",
      productId: "lana",
      title: "Lana fina 2-7",
      available: 5,
    });
  });

  it("devuelve OUT_OF_STOCK si un producto no tiene stock", () => {
    expect(buildOrder([{ ...lana, stock: 0 }], [{ productId: "lana", quantity: 1 }])).toMatchObject(
      { ok: false, code: "OUT_OF_STOCK", available: 0 },
    );
  });

  it("devuelve PRODUCT_NOT_FOUND si el producto no existe", () => {
    expect(buildOrder([lana], [{ productId: "fantasma", quantity: 1 }])).toEqual({
      ok: false,
      code: "PRODUCT_NOT_FOUND",
      productId: "fantasma",
    });
  });

  it("suma las cantidades de un producto repetido antes de comprobar el stock", () => {
    const items = [
      { productId: "lana", quantity: 3 },
      { productId: "lana", quantity: 3 },
    ];
    expect(buildOrder([lana], items)).toMatchObject({ ok: false, code: "OUT_OF_STOCK" });

    const ok = buildOrder(
      [lana],
      [
        { productId: "lana", quantity: 2 },
        { productId: "lana", quantity: 3 },
      ],
    );
    expect(ok).toMatchObject({ ok: true, totalCents: 5 * 120000 });
    expect(ok.ok && ok.lines).toHaveLength(1);
  });
});

describe("orderNumber", () => {
  it("devuelve los primeros 8 caracteres del id", () => {
    expect(orderNumber("0a1b2c3d-1111-4222-8333-444455556666")).toBe("0a1b2c3d");
  });
});
