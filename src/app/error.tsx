"use client";

import { useEffect } from "react";

/**
 * Error de una página (p. ej. la base de datos no responde): se muestra un mensaje con la opción de
 * reintentar, en vez de dejar un spinner o una pantalla en blanco. El layout (NavBar) se mantiene.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="emptyState" role="alert">
      <h2>No pudimos cargar los productos</h2>
      <p>Hubo un problema de nuestro lado. Probá de nuevo en unos instantes.</p>
      <button type="button" className="btn btn-primary" onClick={() => retry()}>
        Reintentar
      </button>
    </main>
  );
}
