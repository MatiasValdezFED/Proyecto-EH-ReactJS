import { getStockStatus } from "@/lib/stock";

/** Contadores del inicio del panel. */
export type AdminSummary = {
  total: number;
  published: number;
  hidden: number;
  /** Sin unidades (`stock <= 0`). */
  outOfStock: number;
  /** Pocas unidades: más de 0 y hasta `LOW_STOCK_THRESHOLD`. No incluye los agotados. */
  lowStock: number;
};

/**
 * Cuenta los productos. Agotados y stock bajo se cuentan sobre **todos** los productos, publicados y
 * ocultos (igual que el total), con el mismo criterio que la tienda: `getStockStatus`.
 */
export function summarizeProducts(
  items: ReadonlyArray<{ published: boolean; stock: number }>,
): AdminSummary {
  const summary: AdminSummary = { total: 0, published: 0, hidden: 0, outOfStock: 0, lowStock: 0 };
  for (const { published, stock } of items) {
    summary.total += 1;
    if (published) summary.published += 1;
    else summary.hidden += 1;
    const status = getStockStatus(stock);
    if (status === "out") summary.outOfStock += 1;
    else if (status === "low") summary.lowStock += 1;
  }
  return summary;
}
