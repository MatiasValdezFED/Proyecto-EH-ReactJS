"use client";

import { useRef, useState } from "react";
import { FaGoogle } from "react-icons/fa6";
import { Button } from "@/components/ui";
import { authClient } from "@/lib/auth-client";
import styles from "./GoogleSignInButton.module.css";

const START_ERROR_MESSAGE = "No pudimos conectar con Google. Probá de nuevo en un momento.";

/**
 * Botón "Ingresar con Google". Pide a Better Auth la dirección de Google y el cliente redirige al
 * navegador hacia ella; al terminar, Google vuelve a `/api/auth/callback/google` y de ahí a
 * `returnTo` (o a `errorUrl` si algo falla). Los dos destinos ya vienen validados del servidor
 * (`safeReturnPath`) y Better Auth además los comprueba contra el origen del sitio.
 */
export default function GoogleSignInButton({
  returnTo,
  errorUrl,
}: {
  returnTo: string;
  errorUrl: string;
}) {
  const busy = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setPending] = useState(false);

  async function handleClick() {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    setPending(true);
    try {
      const { error: authError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: returnTo,
        errorCallbackURL: errorUrl,
      });
      // Sin error, el navegador ya se está yendo a Google: el botón queda en "Conectando...".
      if (!authError) return;
      setError(START_ERROR_MESSAGE);
    } catch {
      setError(START_ERROR_MESSAGE);
    }
    busy.current = false;
    setPending(false);
  }

  return (
    <div className={styles.wrapper}>
      <Button
        type="button"
        variant="secondary"
        size="lg"
        fullWidth
        loading={isPending}
        onClick={handleClick}
      >
        <span className={styles.content}>
          <FaGoogle aria-hidden="true" focusable="false" />
          {isPending ? "Conectando con Google..." : "Ingresar con Google"}
        </span>
      </Button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
