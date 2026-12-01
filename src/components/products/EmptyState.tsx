import Link from "next/link";

/** Estado explícito para una lista sin productos (nunca un spinner infinito). */
export default function EmptyState({
  message,
  showCatalogLink = false,
}: {
  message: string;
  showCatalogLink?: boolean;
}) {
  return (
    <div className="emptyState">
      <p>{message}</p>
      {showCatalogLink && <Link href="/">Ver el catálogo completo</Link>}
    </div>
  );
}
