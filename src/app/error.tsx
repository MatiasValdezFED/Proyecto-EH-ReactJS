"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";
import styles from "./error.module.css";

/**
 * Error de una página (p. ej. la base de datos no responde): se muestra un mensaje con la opción de
 * reintentar, en vez de dejar un spinner o una pantalla en blanco. El layout (NavBar) se mantiene.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={styles.page} role="alert">
      <h2 className={styles.title}>No pudimos cargar los productos</h2>
      <p className={styles.text}>
        Hubo un problema de nuestro lado. Probá de nuevo en unos instantes.
      </p>
      <Button onClick={() => retry()}>Reintentar</Button>
    </main>
  );
}
