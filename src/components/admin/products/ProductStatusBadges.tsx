import { Badge } from "@/components/ui";
import { FALLBACK_IMAGE_URL } from "@/lib/images/validation";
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

/** "Sin foto": el producto usa la imagen genérica porque no se le cargó una (EH-72). */
export function NoPhotoBadge({ imageUrl }: { imageUrl: string }) {
  return imageUrl === FALLBACK_IMAGE_URL ? <Badge variant="neutral">Sin foto</Badge> : null;
}
