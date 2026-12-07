import { LOW_STOCK_THRESHOLD } from "./config";

export type StockStatus = "in-stock" | "low" | "out";

/** Estado de stock de un producto: sin unidades, pocas (hasta `LOW_STOCK_THRESHOLD`) o suficientes. */
export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return "out";
  return stock <= LOW_STOCK_THRESHOLD ? "low" : "in-stock";
}
