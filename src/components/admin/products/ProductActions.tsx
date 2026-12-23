"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProduct, setProductPublished } from "@/app/admin/(panel)/productos/actions";
import { Button, ConfirmDialog } from "@/components/ui";
import { ADMIN_PRODUCTS_PATH, PRODUCT_DELETED_PARAM } from "@/lib/admin-paths";
import { showToast } from "@/lib/toast";
import styles from "./ProductActions.module.css";

const SUCCESS_BACKGROUND = "linear-gradient(to right, black, black)";
const ERROR_BACKGROUND = "var(--color-error)";
const NETWORK_ERROR_MESSAGE = "No pudimos conectar. Revisá tu conexión e intentá de nuevo.";

type Dialog = "closed" | "confirm" | "has-orders";

/**
 * Ocultar/mostrar y eliminar un producto (EH-74), en la lista y en la edición.
 *
 * - **Ocultar o mostrar** se aplica al instante (sin confirmación: se puede deshacer).
 * - **Eliminar** pide confirmación en un diálogo accesible ("Esto no se puede deshacer"). Si el
 *   producto aparece en pedidos, el servidor no lo borra y el diálogo lo explica y ofrece ocultarlo.
 *
 * Con `afterDelete="list"` (la pantalla de edición, que deja de existir) se vuelve a la lista con el
 * aviso; en la lista basta con refrescarla.
 */
export default function ProductActions({
  productId,
  title,
  published,
  afterDelete = "refresh",
}: {
  productId: string;
  title: string;
  published: boolean;
  afterDelete?: "refresh" | "list";
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>("closed");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [hasOrdersMessage, setHasOrdersMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function togglePublished(next: boolean, onDone?: () => void) {
    startTransition(async () => {
      try {
        const result = await setProductPublished({ id: productId, published: next });
        if (result.ok) {
          showToast(
            result.published ? "Producto visible en la tienda" : "Producto oculto",
            SUCCESS_BACKGROUND,
          );
          onDone?.();
          router.refresh();
        } else {
          setDialogError(result.message);
          showToast(result.message, ERROR_BACKGROUND);
        }
      } catch {
        setDialogError(NETWORK_ERROR_MESSAGE);
        showToast(NETWORK_ERROR_MESSAGE, ERROR_BACKGROUND);
      }
    });
  }

  function confirmDelete() {
    setDialogError(null);
    startTransition(async () => {
      try {
        const result = await deleteProduct({ id: productId });
        if (result.ok) {
          setDialog("closed");
          if (afterDelete === "list") {
            router.push(`${ADMIN_PRODUCTS_PATH}?${PRODUCT_DELETED_PARAM}=1`);
          } else {
            showToast("Producto eliminado", SUCCESS_BACKGROUND);
            router.refresh();
          }
        } else if (result.reason === "has-orders") {
          setHasOrdersMessage(result.message);
          setDialog("has-orders");
        } else {
          setDialogError(result.message);
        }
      } catch {
        setDialogError(NETWORK_ERROR_MESSAGE);
      }
    });
  }

  function closeDialog() {
    setDialog("closed");
    setDialogError(null);
  }

  return (
    <span className={styles.actions}>
      <Button
        variant="secondary"
        size="sm"
        disabled={isPending}
        onClick={() => togglePublished(!published)}
      >
        {published ? "Ocultar" : "Mostrar"} <span className="sr-only">{title}</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={styles.delete}
        disabled={isPending}
        onClick={() => setDialog("confirm")}
      >
        Eliminar <span className="sr-only">{title}</span>
      </Button>

      <ConfirmDialog
        open={dialog === "confirm"}
        onClose={closeDialog}
        title="¿Eliminar este producto?"
        confirmLabel="Eliminar"
        onConfirm={confirmDelete}
        danger
        busy={isPending}
        error={dialogError}
      >
        <p>
          Vas a eliminar <strong>{title}</strong>. Esto no se puede deshacer.
        </p>
        <p>Si solo querés sacarlo de la tienda por un tiempo, es mejor ocultarlo.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === "has-orders"}
        onClose={closeDialog}
        title="No se puede eliminar"
        cancelLabel={published ? "Cancelar" : "Entendido"}
        confirmLabel={published ? "Ocultar producto" : undefined}
        onConfirm={() => togglePublished(false, closeDialog)}
        busy={isPending}
        error={dialogError}
      >
        <p>{hasOrdersMessage}</p>
      </ConfirmDialog>
    </span>
  );
}
