import { Badge } from "@/components/ui";
import { getStockStatus } from "@/lib/stock";
import styles from "./StockIndicator.module.css";

/**
 * Estado de stock del detalle, con los mismos textos que las tarjetas del catálogo
 * ("Últimas unidades", "Sin stock") y "Disponible" cuando hay suficiente.
 */
export default function StockIndicator({ stock }: { stock: number }) {
  const status = getStockStatus(stock);

  return (
    <p className={styles.stock} data-stock={status}>
      {status === "in-stock" && <Badge variant="success">Disponible</Badge>}
      {status === "low" && (
        <>
          <Badge variant="accent">Últimas unidades</Badge>
          <span className={styles.left}>{stock === 1 ? "Queda 1" : `Quedan ${stock}`}</span>
        </>
      )}
      {status === "out" && <Badge variant="error">Sin stock</Badge>}
    </p>
  );
}
