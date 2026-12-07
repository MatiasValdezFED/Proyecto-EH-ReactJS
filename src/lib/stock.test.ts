import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD } from "./config";
import { getStockStatus } from "./stock";

describe("getStockStatus (EH-51)", () => {
  it("sin unidades (o negativo) es 'out'", () => {
    expect(getStockStatus(0)).toBe("out");
    expect(getStockStatus(-1)).toBe("out");
  });

  it("desde 1 unidad hasta el umbral inclusive es 'low'", () => {
    expect(getStockStatus(1)).toBe("low");
    expect(getStockStatus(LOW_STOCK_THRESHOLD)).toBe("low");
  });

  it("por encima del umbral es 'in-stock'", () => {
    expect(getStockStatus(LOW_STOCK_THRESHOLD + 1)).toBe("in-stock");
    expect(getStockStatus(150)).toBe("in-stock");
  });
});
