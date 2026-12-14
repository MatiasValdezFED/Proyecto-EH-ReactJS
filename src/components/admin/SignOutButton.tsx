"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui";
import { ADMIN_LOGIN_PATH } from "@/lib/admin-paths";
import { authClient } from "@/lib/auth-client";
import styles from "./SignOutButton.module.css";

const SIGN_OUT_ERROR = "No pudimos cerrar la sesión. Probá de nuevo.";

/**
 * Cierra la sesión y vuelve al login. Si no se pudo (sin conexión, por ejemplo), la sesión sigue
 * abierta: se avisa con un mensaje en vez de dejar a la persona creyendo que salió.
 */
export default function SignOutButton({
  variant = "secondary",
  size = "md",
  fullWidth,
  children = "Salir",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const { error: authError } = await authClient.signOut();
        if (authError) {
          setError(SIGN_OUT_ERROR);
          return;
        }
        router.replace(ADMIN_LOGIN_PATH);
        router.refresh();
      } catch {
        setError(SIGN_OUT_ERROR);
      } finally {
        busy.current = false;
      }
    });
  }

  return (
    <span className={styles.wrapper}>
      <Button
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        loading={isPending}
        onClick={handleClick}
      >
        {children}
      </Button>
      {error && (
        <span role="alert" className={styles.error}>
          {error}
        </span>
      )}
    </span>
  );
}
