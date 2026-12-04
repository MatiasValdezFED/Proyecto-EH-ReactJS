import Link from "next/link";

/** Estado explícito para una lista sin productos (nunca un spinner infinito). */
export default function EmptyState({
  message,
  showCatalogLink = false,
  action,
}: {
  message: string;
  showCatalogLink?: boolean;
  /** Link opcional para salir del estado vacío (p. ej. limpiar la búsqueda). */
  action?: { href: string; label: string };
}) {
  return (
    <div className="emptyState">
      <p>{message}</p>
      {action && <Link href={action.href}>{action.label}</Link>}
      {showCatalogLink && <Link href="/">Ver el catálogo completo</Link>}
    </div>
  );
}
