"use client";

import AdminErrorState from "@/components/admin/AdminErrorState";

/** Error de una pantalla del panel: se muestra dentro de la estructura del panel (EH-68). */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <AdminErrorState error={error} retry={retry} />;
}
