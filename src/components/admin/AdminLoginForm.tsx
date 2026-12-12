"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa6";
import { Button, Card, IconButton } from "@/components/ui";
import { ADMIN_HOME } from "@/lib/admin-paths";
import { authClient } from "@/lib/auth-client";
import { LOGIN_ERROR_MESSAGE, TOO_MANY_ATTEMPTS_MESSAGE } from "@/lib/login-messages";
import { adminLoginSchema } from "@/lib/validation/admin-credentials";
import styles from "./AdminLoginForm.module.css";

const NETWORK_ERROR_MESSAGE = "No pudimos conectar. Revisá tu conexión e intentá de nuevo.";

/**
 * Formulario de ingreso de la administradora: email y contraseña (con botón para mostrarla u
 * ocultarla). `autoComplete` permite que el navegador y los gestores de contraseñas la recuerden. El
 * error es un solo mensaje genérico, anunciado por `role="alert"` y asociado a ambos campos.
 */
export default function AdminLoginForm() {
  const router = useRouter();
  const passwordRef = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  // Pedido de enfocar la contraseña: se cumple recién cuando el campo vuelve a estar habilitado.
  const focusPassword = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!isPending && focusPassword.current) {
      focusPassword.current = false;
      passwordRef.current?.focus();
    }
  }, [isPending, error]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    if (!adminLoginSchema.safeParse({ email, password }).success) {
      setError("Completá tu email y tu contraseña.");
      return;
    }

    setError(null);
    submitting.current = true;
    startTransition(async () => {
      try {
        const { error: authError } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (!authError) {
          router.replace(ADMIN_HOME);
          router.refresh();
          return;
        }
        setError(authError.status === 429 ? TOO_MANY_ATTEMPTS_MESSAGE : LOGIN_ERROR_MESSAGE);
        setPassword("");
        focusPassword.current = true;
      } catch {
        setError(NETWORK_ERROR_MESSAGE);
      } finally {
        submitting.current = false;
      }
    });
  }

  return (
    <Card as="div" padding="md" className={styles.card}>
      <form onSubmit={handleSubmit} noValidate>
        <div className={styles.field}>
          <label htmlFor="email" className={styles.label}>
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={styles.input}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "login-error" : undefined}
            disabled={isPending}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="password" className={styles.label}>
            Contraseña
          </label>
          <div className={styles.control}>
            <input
              ref={passwordRef}
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={`${styles.input} ${styles.passwordInput}`}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "login-error" : undefined}
              disabled={isPending}
            />
            <IconButton
              label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
              className={styles.toggle}
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </IconButton>
          </div>
        </div>

        {error && (
          <p id="login-error" role="alert" className={styles.error}>
            {error}
          </p>
        )}

        <Button type="submit" size="lg" fullWidth loading={isPending}>
          {isPending ? "Ingresando..." : "Ingresar"}
        </Button>
      </form>
    </Card>
  );
}
