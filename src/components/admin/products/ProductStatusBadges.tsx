import { Badge } from "@/components/ui";
import { getStockStatus } from "@/lib/stock";

/** "Agotado" (sin unidades) o "Stock bajo" (hasta `LOW_STOCK_THRESHOLD`); nada si hay suficiente. */
export function StockBadge({ stock }: { stock: number }) {
  const status = getStockStatus(stock);
  if (status === "out") return <Badge variant="error">Agotado</Badge>;
  if (status === "low") return <Badge variant="warning">Stock bajo</Badge>;
  return null;
}

/** "Publicado" (se ve en la tienda) u "Oculto" (no se ve ni se puede comprar). */
export function PublishedBadge({ published }: { published: boolean }) {
  return published ? (
    <Badge variant="success">Publicado</Badge>
  ) : (
    <Badge variant="neutral">Oculto</Badge>
  );
}
