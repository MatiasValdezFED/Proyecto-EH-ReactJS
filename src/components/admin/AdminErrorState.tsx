"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";
import styles from "./AdminErrorState.module.css";

/**
 * Error de una pantalla del panel (la base no responde, por ejemplo): mensaje simple con la opción
 * de reintentar. No muestra el detalle técnico; se deja en la consola del navegador. El panel se
 * mantiene alrededor, así que la navegación sigue disponible.
 */
export default function AdminErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className={styles.error} role="alert">
      <h1 className={styles.title}>No pudimos cargar esta pantalla</h1>
      <p className={styles.text}>
        Hubo un problema de nuestro lado. Probá de nuevo en unos instantes.
      </p>
      <Button onClick={() => retry()}>Reintentar</Button>
    </div>
  );
}
