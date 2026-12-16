"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { showToast } from "@/lib/toast";

/**
 * Muestra un aviso ("Producto cargado", "Cambios guardados") cuando la lista llega con el parámetro
 * que dejan las acciones de alta y edición, y saca el parámetro de la dirección para que no reaparezca
 * al recargar. Sin `message` no hace nada.
 */
export default function ProductFlashToast({ message }: { message: string | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef(false);

  useEffect(() => {
    if (!message || shown.current) return;
    shown.current = true;
    showToast(message, "linear-gradient(to right, black, black)");
    router.replace(pathname);
  }, [message, pathname, router]);

  return null;
}
