import { FaCircleCheck, FaCircleExclamation } from "react-icons/fa6";
import styles from "./CheckoutField.module.css";

export type FieldState = "idle" | "error" | "valid";

type CheckoutFieldProps = {
  name: string;
  label: string;
  required: boolean;
  type: string;
  value: string;
  autoComplete: string;
  inputMode?: "numeric";
  /** Mensaje de error ya resuelto; si existe, el campo se ve en error. */
  error?: string;
  /** `true` cuando el valor ya se revisó y es correcto: se ve en verde con un tilde. */
  valid?: boolean;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
};

/**
 * Campo del formulario de compra: etiqueta, entrada y mensaje. El estado (error o correcto) se
 * comunica con color, con un ícono y con texto; el error además queda asociado al campo con
 * `aria-describedby` para que un lector de pantalla lo lea.
 */
export default function CheckoutField({
  name,
  label,
  required,
  type,
  value,
  autoComplete,
  inputMode,
  error,
  valid = false,
  disabled,
  onChange,
  onBlur,
}: CheckoutFieldProps) {
  const errorId = `${name}-error`;
  const state: FieldState = error ? "error" : valid ? "valid" : "idle";

  return (
    <div className={styles.field} data-state={state}>
      <label htmlFor={name} className={styles.label}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      <div className={styles.control}>
        <input
          id={name}
          name={name}
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          required={required}
          value={value}
          className={styles.input}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          disabled={disabled}
        />
        {state === "error" && <FaCircleExclamation className={styles.icon} aria-hidden="true" />}
        {state === "valid" && <FaCircleCheck className={styles.icon} aria-hidden="true" />}
      </div>
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
