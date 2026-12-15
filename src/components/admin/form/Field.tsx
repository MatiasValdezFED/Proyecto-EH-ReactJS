import { useId } from "react";
import type { ComponentPropsWithRef, ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import styles from "./Field.module.css";

/** Lo que comparten todos los campos del panel: etiqueta, ayuda y mensaje de error. */
type FieldBase = {
  label: string;
  /** Muestra "(opcional)" junto a la etiqueta. Los campos son obligatorios salvo que se diga. */
  optional?: boolean;
  /** Texto de ayuda debajo del campo. */
  hint?: string;
  /** Mensaje de error: pinta el campo en rojo y se anuncia a los lectores de pantalla. */
  error?: string | null;
};

type Ids = { id: string; describedBy: string | undefined };

function FieldShell({
  id,
  label,
  optional,
  hint,
  error,
  className,
  below,
  children,
}: FieldBase & {
  id: string;
  className?: string;
  /** Contenido extra debajo de la ayuda y del error (por ejemplo, una vista previa). */
  below?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {optional && <span className={styles.optional}> (opcional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {below}
    </div>
  );
}

/** Id del campo (el que se pasa o uno generado) y los ids de su ayuda y su error para `aria-describedby`. */
function useFieldIds(idProp: string | undefined, { hint, error }: FieldBase): Ids {
  const generated = useId();
  const id = idProp ?? generated;
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return { id, describedBy: describedBy || undefined };
}

export type TextFieldProps = FieldBase &
  Omit<ComponentPropsWithRef<"input">, "id"> & {
    id?: string;
  };

/** Campo de una línea con etiqueta (texto, email, contraseña, número…). */
export function TextField({
  label,
  optional,
  hint,
  error,
  id: idProp,
  className,
  ...rest
}: TextFieldProps) {
  const { id, describedBy } = useFieldIds(idProp, { label, hint, error });
  return (
    <FieldShell id={id} label={label} optional={optional} hint={hint} error={error}>
      <input
        {...rest}
        id={id}
        className={cx(styles.control, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
    </FieldShell>
  );
}

export type TextAreaFieldProps = FieldBase &
  Omit<ComponentPropsWithRef<"textarea">, "id"> & {
    id?: string;
  };

/** Área de texto con etiqueta, para descripciones largas. */
export function TextAreaField({
  label,
  optional,
  hint,
  error,
  id: idProp,
  className,
  rows = 4,
  ...rest
}: TextAreaFieldProps) {
  const { id, describedBy } = useFieldIds(idProp, { label, hint, error });
  return (
    <FieldShell id={id} label={label} optional={optional} hint={hint} error={error}>
      <textarea
        {...rest}
        id={id}
        rows={rows}
        className={cx(styles.control, styles.textarea, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
    </FieldShell>
  );
}

export type SelectFieldProps = FieldBase &
  Omit<ComponentPropsWithRef<"select">, "id"> & {
    id?: string;
  };

/** Lista desplegable con etiqueta. Las opciones (`<option>`) van como hijos. */
export function SelectField({
  label,
  optional,
  hint,
  error,
  id: idProp,
  className,
  children,
  ...rest
}: SelectFieldProps) {
  const { id, describedBy } = useFieldIds(idProp, { label, hint, error });
  return (
    <FieldShell id={id} label={label} optional={optional} hint={hint} error={error}>
      <div className={styles.selectWrap}>
        <select
          {...rest}
          id={id}
          className={cx(styles.control, styles.select, className)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        >
          {children}
        </select>
      </div>
    </FieldShell>
  );
}

export type FileFieldProps = FieldBase &
  Omit<ComponentPropsWithRef<"input">, "id" | "type"> & {
    id?: string;
    /** Vista previa u otros controles que van debajo del selector. */
    children?: ReactNode;
  };

/** Selector de archivo con etiqueta. En el celular, con `accept="image/*"`, permite sacar la foto. */
export function FileField({
  label,
  optional,
  hint,
  error,
  id: idProp,
  className,
  children,
  ...rest
}: FileFieldProps) {
  const { id, describedBy } = useFieldIds(idProp, { label, hint, error });
  return (
    <FieldShell
      id={id}
      label={label}
      optional={optional}
      hint={hint}
      error={error}
      below={children}
    >
      <input
        {...rest}
        id={id}
        type="file"
        className={cx(styles.control, styles.file, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
    </FieldShell>
  );
}
