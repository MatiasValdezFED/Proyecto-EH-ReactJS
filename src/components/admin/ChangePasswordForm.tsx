"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";
import { TOO_MANY_ATTEMPTS_MESSAGE } from "@/lib/login-messages";
import { changePasswordSchema } from "@/lib/validation/admin-credentials";
import { TextField, SubmitButton } from "./form";
import styles from "./ChangePasswordForm.module.css";

const FIELDS = ["currentPassword", "newPassword", "confirmPassword"] as const;
type FieldName = (typeof FIELDS)[number];
type Errors = Partial<Record<FieldName, string>>;

const WRONG_PASSWORD_MESSAGE = "La contraseña actual no es correcta.";
const GENERIC_ERROR_MESSAGE = "No pudimos cambiar la contraseña. Probá de nuevo en unos instantes.";
const NETWORK_ERROR_MESSAGE = "No pudimos conectar. Revisá tu conexión e intentá de nuevo.";
const SUCCESS_MESSAGE =
  "Listo, cambiaste tu contraseña. Cerramos tu sesión en los demás dispositivos.";

/**
 * Cambio de contraseña de la administradora: pide la actual, la nueva y su repetición. Valida en el
 * navegador con el mismo esquema (largo mínimo igual al del script de creación) y el servidor
 * (Better Auth, vía `/api/auth`) vuelve a exigir el largo y comprueba la actual. Pasa por la API de
 * la librería y no por una Server Action para que valga su límite de intentos. Al cambiarla se
 * cierran las sesiones de los demás dispositivos; esta sigue abierta.
 */
export default function ChangePasswordForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  // Campo a enfocar: se cumple cuando vuelven a estar habilitados (terminada la transición).
  const focusRequest = useRef<FieldName | null>(null);
  const [values, setValues] = useState<Record<FieldName, string>>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [isPending, startTransition] = useTransition();

  const setValue = (name: FieldName) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setValues((current) => ({ ...current, [name]: event.target.value }));

  /** Enfoca un campo por su nombre (se llama desde eventos y efectos, nunca durante el render). */
  function focusField(name: FieldName) {
    (formRef.current?.elements.namedItem(name) as HTMLInputElement | null)?.focus();
  }

  useEffect(() => {
    if (!isPending && focusRequest.current) {
      focusField(focusRequest.current);
      focusRequest.current = null;
    }
  }, [isPending, errors]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setSuccess(false);
    setFormError(null);

    const parsed = changePasswordSchema.safeParse(values);
    if (!parsed.success) {
      const found: Errors = {};
      for (const issue of parsed.error.issues) {
        const name = issue.path[0] as FieldName;
        found[name] ??= issue.message;
      }
      setErrors(found);
      const first = FIELDS.find((name) => found[name]);
      if (first) focusField(first);
      return;
    }

    setErrors({});
    submitting.current = true;
    startTransition(async () => {
      try {
        const { error } = await authClient.changePassword({
          currentPassword: parsed.data.currentPassword,
          newPassword: parsed.data.newPassword,
          revokeOtherSessions: true,
        });
        if (!error) {
          setValues({ currentPassword: "", newPassword: "", confirmPassword: "" });
          setSuccess(true);
          router.refresh();
          return;
        }
        if (error.status === 429) {
          setFormError(TOO_MANY_ATTEMPTS_MESSAGE);
        } else if (error.code === "INVALID_PASSWORD") {
          setErrors({ currentPassword: WRONG_PASSWORD_MESSAGE });
          setValues((current) => ({ ...current, currentPassword: "" }));
          focusRequest.current = "currentPassword";
        } else {
          setFormError(GENERIC_ERROR_MESSAGE);
        }
      } catch {
        setFormError(NETWORK_ERROR_MESSAGE);
      } finally {
        submitting.current = false;
      }
    });
  }

  const field = (name: FieldName) => ({
    name,
    type: showPasswords ? "text" : "password",
    value: values[name],
    onChange: setValue(name),
    error: errors[name] ?? null,
    disabled: isPending,
    spellCheck: false,
    autoCapitalize: "none" as const,
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate aria-label="Cambiar la contraseña">
      <TextField
        label="Contraseña actual"
        autoComplete="current-password"
        {...field("currentPassword")}
      />
      <TextField
        label="Contraseña nueva"
        hint="Al menos 12 caracteres. Una frase larga es más segura y más fácil de recordar."
        autoComplete="new-password"
        {...field("newPassword")}
      />
      <TextField
        label="Repetí la contraseña nueva"
        autoComplete="new-password"
        {...field("confirmPassword")}
      />

      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={showPasswords}
          onChange={(event) => setShowPasswords(event.target.checked)}
        />
        Mostrar las contraseñas
      </label>

      {formError && (
        <p role="alert" className={styles.formError}>
          {formError}
        </p>
      )}
      {success && (
        <p role="status" className={styles.success}>
          {SUCCESS_MESSAGE}
        </p>
      )}

      <SubmitButton size="lg" fullWidth loading={isPending} pendingLabel="Guardando...">
        Cambiar contraseña
      </SubmitButton>
    </form>
  );
}
