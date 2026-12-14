"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SelectField, TextField } from "@/components/admin/form";
import { Button } from "@/components/ui";
import {
  ADMIN_PRODUCT_SORT_LABELS,
  ADMIN_PRODUCT_SORTS,
  ADMIN_PRODUCT_STATUS_LABELS,
  ADMIN_PRODUCT_STATUSES,
  buildAdminProductsHref,
  hasActiveFilters,
  type AdminProductFilters as Filters,
  type AdminProductSort,
  type AdminProductStatus,
} from "@/lib/admin-product-filters";
import { normalizeQuery, MAX_QUERY_LENGTH } from "@/lib/catalog-search";
import { CATEGORIES, isCategorySlug, type CategorySlug } from "@/lib/categories";
import styles from "./AdminProductFilters.module.css";

const DEBOUNCE_MS = 300;

type Fields = { text: string; category: string; status: string; sort: AdminProductSort };

const toFields = ({ query, category, status, sort }: Omit<Filters, "page">): Fields => ({
  text: query ?? "",
  category: category ?? "",
  status: status ?? "",
  sort,
});

/**
 * Búsqueda, filtros y orden de la lista de productos. El estado vive en la URL: es un
 * `<form method="get">`, así que funciona sin JavaScript. Con JavaScript la URL se actualiza sola
 * (con espera al escribir, al instante al elegir una opción). Cualquier cambio vuelve a la página 1.
 */
export default function AdminProductFilters({
  query,
  category,
  status,
  sort,
}: Omit<Filters, "page">) {
  const router = useRouter();
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [fields, setFields] = useState<Fields>(toFields({ query, category, status, sort }));

  // Si la URL cambia por otro lado (p. ej. "Limpiar filtros"), los campos la siguen. Lo que se está
  // escribiendo no se pisa si ya equivale a la URL (p. ej. con un espacio al final).
  const urlKey = [query, category, status, sort].join("|");
  const [seenKey, setSeenKey] = useState(urlKey);
  if (urlKey !== seenKey) {
    setSeenKey(urlKey);
    setFields((current) => ({
      ...toFields({ query, category, status, sort }),
      text: normalizeQuery(current.text) === query ? current.text : (query ?? ""),
    }));
  }

  const cancelPending = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => cancelPending, []);

  const update = (next: Fields, immediately: boolean) => {
    cancelPending();
    const go = () =>
      router.replace(
        buildAdminProductsHref(
          {
            query: normalizeQuery(next.text),
            category: isCategorySlug(next.category) ? next.category : undefined,
            status: (ADMIN_PRODUCT_STATUSES as readonly string[]).includes(next.status)
              ? (next.status as AdminProductStatus)
              : undefined,
            sort: next.sort,
          },
          pathname,
        ),
        { scroll: false },
      );
    if (immediately) go();
    else timer.current = setTimeout(go, DEBOUNCE_MS);
  };

  const change = (patch: Partial<Fields>, immediately: boolean) => {
    const next = { ...fields, ...patch };
    setFields(next);
    update(next, immediately);
  };

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    // Con JavaScript se evita la recarga completa; sin él, el navegador envía el formulario.
    event.preventDefault();
    update(fields, true);
  };

  return (
    <form
      method="get"
      role="search"
      aria-label="Buscar y filtrar productos"
      className={styles.form}
      onSubmit={onSubmit}
    >
      <div className={styles.search}>
        <TextField
          label="Buscar por nombre"
          type="search"
          name="q"
          value={fields.text}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Lana, hilo, cierre…"
          autoComplete="off"
          onChange={(event) => change({ text: event.target.value }, false)}
        />
      </div>
      <SelectField
        label="Categoría"
        name="category"
        value={fields.category}
        onChange={(event) => change({ category: event.target.value }, true)}
      >
        <option value="">Todas</option>
        {CATEGORIES.map(({ slug, label }: { slug: CategorySlug; label: string }) => (
          <option key={slug} value={slug}>
            {label}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Estado"
        name="status"
        value={fields.status}
        onChange={(event) => change({ status: event.target.value }, true)}
      >
        <option value="">Todos</option>
        {ADMIN_PRODUCT_STATUSES.map((value) => (
          <option key={value} value={value}>
            {ADMIN_PRODUCT_STATUS_LABELS[value]}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Ordenar por"
        name="sort"
        value={fields.sort}
        onChange={(event) => change({ sort: event.target.value as AdminProductSort }, true)}
      >
        {ADMIN_PRODUCT_SORTS.map((value) => (
          <option key={value} value={value}>
            {ADMIN_PRODUCT_SORT_LABELS[value]}
          </option>
        ))}
      </SelectField>
      <div className={styles.actions}>
        <Button type="submit">Buscar</Button>
        {hasActiveFilters({ query, category, status }) && (
          <Button href={buildAdminProductsHref({ sort }, pathname)} variant="ghost">
            Limpiar filtros
          </Button>
        )}
      </div>
    </form>
  );
}
