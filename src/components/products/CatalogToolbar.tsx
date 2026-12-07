"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  buildCatalogHref,
  normalizeQuery,
  SORT_LABELS,
  SORT_OPTIONS,
  type CatalogSort,
} from "@/lib/catalog-search";
import { Button } from "@/components/ui";
import styles from "./CatalogToolbar.module.css";

const DEBOUNCE_MS = 300;

/**
 * Búsqueda y orden del catálogo. El estado vive en la URL: es un `<form method="get">`, así que
 * funciona sin JavaScript. Con JavaScript, la URL se actualiza sola (con debounce) mientras se escribe.
 */
export default function CatalogToolbar({
  query,
  sort,
}: {
  /** Búsqueda vigente en la URL (ya validada). */
  query?: string;
  sort: CatalogSort;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchId = useId();
  const sortId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [text, setText] = useState(query ?? "");
  const [order, setOrder] = useState(sort);

  // Si la URL cambia por otro lado (p. ej. "Limpiar búsqueda"), los campos la siguen. Si lo que hay
  // escrito ya equivale a la URL (p. ej. con un espacio al final) no se pisa mientras se escribe.
  const [seenQuery, setSeenQuery] = useState(query);
  if (query !== seenQuery) {
    setSeenQuery(query);
    if (normalizeQuery(text) !== query) setText(query ?? "");
  }
  const [seenSort, setSeenSort] = useState(sort);
  if (sort !== seenSort) {
    setSeenSort(sort);
    setOrder(sort);
  }

  const cancelPending = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => cancelPending, []);

  const update = (nextText: string, nextOrder: CatalogSort, immediately: boolean) => {
    cancelPending();
    const go = () =>
      router.replace(
        buildCatalogHref(pathname, { query: normalizeQuery(nextText), sort: nextOrder }),
        { scroll: false },
      );
    if (immediately) go();
    else timer.current = setTimeout(go, DEBOUNCE_MS);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Con JavaScript se evita la recarga completa; sin él, el navegador envía el formulario.
    event.preventDefault();
    update(text, order, true);
  };

  return (
    <form method="get" role="search" className={styles.toolbar} onSubmit={onSubmit}>
      <div className={`${styles.field} ${styles.search}`}>
        <label htmlFor={searchId}>Buscar productos</label>
        <input
          id={searchId}
          type="search"
          name="q"
          value={text}
          maxLength={100}
          placeholder="Lana, hilo, cierre…"
          onChange={(event) => {
            setText(event.target.value);
            update(event.target.value, order, false);
          }}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={sortId}>Ordenar por</label>
        <select
          id={sortId}
          name="sort"
          value={order}
          onChange={(event) => {
            const next = event.target.value as CatalogSort;
            setOrder(next);
            update(text, next, false);
          }}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {SORT_LABELS[option]}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" className={styles.submit}>
        Buscar
      </Button>
    </form>
  );
}
