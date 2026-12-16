"use client";

import { useRef, useState, useTransition } from "react";
import { adjustStock } from "@/app/admin/(panel)/productos/actions";
import { showToast } from "@/lib/toast";
import { PRODUCT_STOCK_MAX } from "@/lib/validation/product";
import styles from "./StockAdjuster.module.css";

const ERROR_BACKGROUND = "var(--color-error)";
const NETWORK_ERROR_MESSAGE = "No pudimos conectar. Revisá tu conexión e intentá de nuevo.";
const INVALID_NUMBER_MESSAGE = `Escribí un número entero entre 0 y ${PRODUCT_STOCK_MAX}.`;

type Change = { kind: "delta"; delta: number } | { kind: "set"; value: number };

/**
 * Ajuste rápido del stock desde la lista (EH-73), sin abrir el formulario: botones − y + (una unidad)
 * y un campo para escribir la cantidad. Cada cambio llama a `adjustStock`, que lo aplica de forma
 * atómica en la base; acá solo se muestra el número que confirma el servidor.
 *
 * El padre lo monta con `key` que incluye el stock, así que se reinicia cuando la lista se actualiza
 * con datos nuevos del servidor (por ejemplo, tras una compra).
 */
export default function StockAdjuster({
  productId,
  title,
  stock,
}: {
  productId: string;
  title: string;
  stock: number;
}) {
  const [confirmed, setConfirmed] = useState(stock);
  const [text, setText] = useState(String(stock));
  const [announcement, setAnnouncement] = useState("");
  const [isPending, startTransition] = useTransition();
  // Una sola petición a la vez: los botones se bloquean mientras espera el servidor.
  const busy = useRef(false);

  function run(change: Change) {
    if (busy.current) return;
    busy.current = true;
    startTransition(async () => {
      try {
        const result = await adjustStock({ id: productId, change });
        if (result.ok) {
          setConfirmed(result.stock);
          setText(String(result.stock));
          setAnnouncement(`Stock de ${title}: ${result.stock}.`);
        } else {
          setText(String(confirmed));
          showToast(result.message, ERROR_BACKGROUND);
        }
      } catch {
        setText(String(confirmed));
        showToast(NETWORK_ERROR_MESSAGE, ERROR_BACKGROUND);
      }
      busy.current = false;
    });
  }

  /** Aplica lo escrito en el campo (Enter o al salir de él). */
  function commitText() {
    if (busy.current) return;
    const trimmed = text.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) > PRODUCT_STOCK_MAX) {
      setText(String(confirmed));
      showToast(INVALID_NUMBER_MESSAGE, ERROR_BACKGROUND);
      return;
    }
    const value = Number(trimmed);
    if (value === confirmed) {
      setText(String(value));
      return;
    }
    run({ kind: "set", value });
  }

  return (
    <form
      className={styles.adjuster}
      onSubmit={(event) => {
        event.preventDefault();
        commitText();
      }}
    >
      <button
        type="button"
        className={styles.step}
        aria-label={`Restar una unidad de ${title}`}
        disabled={isPending || confirmed <= 0}
        onClick={() => run({ kind: "delta", delta: -1 })}
      >
        −
      </button>
      <input
        className={styles.input}
        inputMode="numeric"
        autoComplete="off"
        aria-label={`Stock de ${title}`}
        value={text}
        disabled={isPending}
        onChange={(event) => setText(event.target.value)}
        onBlur={commitText}
      />
      <button
        type="button"
        className={styles.step}
        aria-label={`Sumar una unidad a ${title}`}
        disabled={isPending || confirmed >= PRODUCT_STOCK_MAX}
        onClick={() => run({ kind: "delta", delta: 1 })}
      >
        +
      </button>
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </form>
  );
}
