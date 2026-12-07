"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import { Button, Container, IconButton } from "@/components/ui";
import { buildCatalogHref, MAX_QUERY_LENGTH, normalizeQuery } from "@/lib/catalog-search";
import styles from "./HeaderSearch.module.css";

/**
 * Buscador del encabezado: un ícono que abre una barra de búsqueda sobre el encabezado y envía a
 * `/?q=…`. Usa la misma normalización que el catálogo (`normalizeQuery`), así que lo que se
 * escribe acá y lo que se lee en la URL coinciden. Se cierra con Esc, con el botón o al buscar.
 */
export default function HeaderSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const inputId = useId();

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = normalizeQuery(inputRef.current?.value ?? "");
    if (!query) {
      inputRef.current?.focus(); // nada que buscar: se queda abierto
      return;
    }
    router.push(buildCatalogHref("/", { query }));
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  return (
    <>
      <IconButton
        ref={toggleRef}
        label="Abrir búsqueda"
        aria-expanded={open}
        aria-controls={formId}
        onClick={() => setOpen(true)}
      >
        <FaMagnifyingGlass />
      </IconButton>

      {/* Sin JavaScript el formulario enviaría `?q=` a `/` igual (`action` y `method`). */}
      <form
        id={formId}
        role="search"
        aria-label="Buscar en la tienda"
        action="/"
        method="get"
        className={styles.form}
        data-open={open}
        inert={!open}
        aria-hidden={!open}
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
      >
        <Container className={styles.inner}>
          <label htmlFor={inputId} className={styles.label}>
            Buscar productos
          </label>
          <input
            ref={inputRef}
            id={inputId}
            name="q"
            type="search"
            className={styles.input}
            placeholder="Lana, hilo, cierre…"
            maxLength={MAX_QUERY_LENGTH}
            autoComplete="off"
            enterKeyHint="search"
          />
          <Button type="submit" size="sm">
            Buscar
          </Button>
          <IconButton label="Cerrar búsqueda" onClick={close}>
            <FaXmark />
          </IconButton>
        </Container>
      </form>
    </>
  );
}
