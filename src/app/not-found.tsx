import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";

export const metadata: Metadata = {
  title: "Página no encontrada",
};

/** 404 del sitio: una ruta que no existe. El layout (NavBar y footer) se mantiene. */
export default function NotFound() {
  return (
    <main className="emptyState notFound">
      <h1>No encontramos esta página</h1>
      <p>Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <Link href="/" className="btn btn-primary">
        Volver al inicio
      </Link>

      <nav aria-label="Categorías" className="notFound__categories">
        <p>O mirá nuestras categorías:</p>
        <ul>
          {CATEGORIES.map(({ slug, label }) => (
            <li key={slug}>
              <Link href={`/category/${slug}`}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
