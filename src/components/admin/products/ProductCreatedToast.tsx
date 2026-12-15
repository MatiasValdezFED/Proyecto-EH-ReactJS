"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { showToast } from "@/lib/toast";

/**
 * Muestra el aviso "Producto cargado" cuando la lista llega con `?creado=1` (la acción de alta
 * redirige así) y saca el parámetro de la dirección para que no reaparezca al recargar.
 */
export default function ProductCreatedToast({ show }: { show: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const shown = useRef(false);

  useEffect(() => {
    if (!show || shown.current) return;
    shown.current = true;
    showToast("Producto cargado", "linear-gradient(to right, black, black)");
    router.replace(pathname);
  }, [show, pathname, router]);

  return null;
}
