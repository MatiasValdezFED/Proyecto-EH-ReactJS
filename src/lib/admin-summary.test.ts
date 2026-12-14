import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD } from "./config";
import { summarizeProducts } from "./admin-summary";

const product = (stock: number, published = true) => ({ stock, published });

describe("summarizeProducts (EH-68)", () => {
  it("sin productos devuelve todo en cero", () => {
    expect(summarizeProducts([])).toEqual({
      total: 0,
      published: 0,
      hidden: 0,
      outOfStock: 0,
      lowStock: 0,
    });
  });

  it("cuenta publicados y ocultos, y el total es su suma", () => {
    const summary = summarizeProducts([
      product(20),
      product(20),
      product(20, false),
      product(20, false),
      product(20, false),
    ]);
    expect(summary).toMatchObject({ total: 5, published: 2, hidden: 3 });
  });

  it("un producto sin unidades es agotado y no cuenta como stock bajo", () => {
    const summary = summarizeProducts([product(0), product(-1)]);
    expect(summary).toMatchObject({ outOfStock: 2, lowStock: 0 });
  });

  it("stock bajo: de 1 hasta el umbral inclusive", () => {
    const summary = summarizeProducts([
      product(1),
      product(LOW_STOCK_THRESHOLD),
      product(LOW_STOCK_THRESHOLD + 1),
    ]);
    expect(summary).toMatchObject({ lowStock: 2, outOfStock: 0 });
  });

  it("agotados y stock bajo cuentan también los productos ocultos", () => {
    const summary = summarizeProducts([product(0, false), product(2, false), product(30)]);
    expect(summary).toMatchObject({ total: 3, hidden: 2, outOfStock: 1, lowStock: 1 });
  });
});
