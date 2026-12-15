"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createProduct } from "@/app/admin/(panel)/productos/nuevo/actions";
import { Button } from "@/components/ui";
import { ADMIN_PRODUCTS_PATH } from "@/lib/admin-paths";
import { CATEGORIES } from "@/lib/categories";
import { uploadProductImage } from "@/lib/images/client-upload";
import { validateImageMeta } from "@/lib/images/validation";
import {
  PRODUCT_DESCRIPTION_MAX,
  PRODUCT_TITLE_MAX,
  parseProductInput,
  type ProductFieldErrors,
  type ProductFormField,
} from "@/lib/validation/product";
import { FileField, SelectField, SubmitButton, TextAreaField, TextField } from "../form";
import styles from "./ProductForm.module.css";

type Values = {
  title: string;
  category: string;
  description: string;
  price: string;
  stock: string;
  published: boolean;
};

const INITIAL_VALUES: Values = {
  title: "",
  category: "",
  description: "",
  price: "",
  stock: "",
  published: true,
};

/** Orden de los campos en pantalla: el primero con error recibe el foco. */
const FIELD_ORDER: ProductFormField[] = [
  "title",
  "category",
  "description",
  "price",
  "stock",
  "imageUrl",
];

const NETWORK_ERROR_MESSAGE = "No pudimos conectar. Revisá tu conexión e intentá de nuevo.";

/**
 * Formulario para cargar un producto. Valida en el navegador con el mismo esquema que la Server Action
 * (que lo vuelve a validar: acá solo se evita el viaje), conserva lo tipeado si algo falla y bloquea
 * el reenvío mientras guarda.
 *
 * La foto se sube al almacenamiento al guardar, directo desde el navegador (una foto de celular supera
 * el límite de 1 MB de una Server Action), y la acción recibe solo su URL. Si la acción rechaza el
 * producto, borra esa foto; por eso se vuelve a subir en el reintento.
 */
export default function ProductForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const submitting = useRef(false);
  /** URL de la foto ya subida: si se perdió la respuesta de la acción, el reintento no la sube otra vez. */
  const uploadedUrl = useRef<string | null>(null);
  const previewRef = useRef<string | null>(null);
  // Identificador del producto: hace idempotente un doble envío (el insert ignora un id repetido).
  const [productId] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState<Values>(INITIAL_VALUES);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<ProductFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Libera la vista previa al desmontar.
  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const setValue =
    (name: keyof Values) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value = event.target.value;
      setValues((current) => ({ ...current, [name]: value }));
    };

  function focusField(name: ProductFormField) {
    (formRef.current?.elements.namedItem(name) as HTMLElement | null)?.focus();
  }

  function showErrors(found: ProductFieldErrors) {
    setErrors(found);
    const first = FIELD_ORDER.find((name) => found[name]);
    if (first) focusField(first);
  }

  function replacePreview(next: string | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next;
    setPreview(next);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0] ?? null;
    uploadedUrl.current = null;
    setErrors((current) => ({ ...current, imageUrl: undefined }));
    if (!chosen) {
      setFile(null);
      replacePreview(null);
      return;
    }
    const error = validateImageMeta(chosen);
    if (error) {
      setErrors((current) => ({ ...current, imageUrl: error }));
      event.target.value = "";
      setFile(null);
      replacePreview(null);
      return;
    }
    setFile(chosen);
    replacePreview(URL.createObjectURL(chosen));
  }

  function removeImage() {
    uploadedUrl.current = null;
    setFile(null);
    replacePreview(null);
    setErrors((current) => ({ ...current, imageUrl: undefined }));
    const input = formRef.current?.elements.namedItem("imageUrl") as HTMLInputElement | null;
    if (input) input.value = "";
    input?.focus();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setFormError(null);

    const payload = { ...values, id: productId, imageUrl: uploadedUrl.current ?? "" };
    const parsed = parseProductInput(payload);
    if (!parsed.ok) {
      showErrors(parsed.errors);
      return;
    }

    setErrors({});
    submitting.current = true;
    startTransition(async () => {
      try {
        let imageUrl = uploadedUrl.current ?? "";
        if (file && !imageUrl) {
          const upload = await uploadProductImage(file);
          if (!upload.ok) {
            showErrors({ imageUrl: upload.error });
            submitting.current = false;
            return;
          }
          imageUrl = upload.url;
          uploadedUrl.current = imageUrl;
        }

        // Si guarda, la acción redirige a la lista y esta línea no llega a continuar.
        const result = await createProduct({ ...payload, imageUrl });
        // Con redirección no hay resultado: se sigue bloqueando el formulario hasta que navegue.
        if (!result) return;
        // La acción ya borró la foto subida: hay que volver a subirla en el próximo intento.
        uploadedUrl.current = null;
        setFormError(result.message);
        if (result.fieldErrors) showErrors(result.fieldErrors);
      } catch {
        setFormError(NETWORK_ERROR_MESSAGE);
      }
      submitting.current = false;
    });
  }

  const field = (name: keyof Values & ProductFormField) => ({
    name,
    value: values[name] as string,
    onChange: setValue(name),
    error: errors[name] ?? null,
    disabled: isPending,
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate aria-label="Cargar un producto">
      <TextField
        label="Nombre"
        hint={`Cómo lo van a ver en la tienda. Hasta ${PRODUCT_TITLE_MAX} caracteres.`}
        autoComplete="off"
        {...field("title")}
      />

      <SelectField label="Categoría" {...field("category")}>
        <option value="" disabled>
          Elegí una categoría
        </option>
        {CATEGORIES.map(({ slug, label }) => (
          <option key={slug} value={slug}>
            {label}
          </option>
        ))}
      </SelectField>

      <TextAreaField
        label="Descripción"
        optional
        hint={`Qué es, medidas, colores... Hasta ${PRODUCT_DESCRIPTION_MAX} caracteres.`}
        {...field("description")}
      />

      <TextField
        label="Precio (en pesos)"
        hint="Podés usar coma o punto para los centavos. Por ejemplo: 1.234,50"
        inputMode="decimal"
        autoComplete="off"
        placeholder="1.234,50"
        {...field("price")}
      />

      <TextField
        label="Stock"
        hint="Cuántas unidades tenés. Si no tenés, poné 0."
        inputMode="numeric"
        autoComplete="off"
        placeholder="0"
        {...field("stock")}
      />

      <FileField
        label="Foto"
        optional
        hint="JPEG, PNG o WebP, hasta 5 MB. En el celular podés sacarla en el momento. Sin foto se muestra una imagen genérica."
        accept="image/*"
        name="imageUrl"
        onChange={handleFileChange}
        error={errors.imageUrl ?? null}
        disabled={isPending}
      >
        {preview && (
          <div className={styles.preview}>
            {/* Vista previa local (`blob:`): `next/image` no sirve para URLs del navegador. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Vista previa de la foto elegida"
              className={styles.previewImage}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={removeImage}
              disabled={isPending}
            >
              Quitar foto
            </Button>
          </div>
        )}
      </FileField>

      <label className={styles.publish}>
        <input
          type="checkbox"
          name="published"
          checked={values.published}
          disabled={isPending}
          onChange={(event) => {
            const published = event.target.checked;
            setValues((current) => ({ ...current, published }));
          }}
        />
        <span>
          <span className={styles.publishLabel}>Mostrar en la tienda</span>
          <span className={styles.publishHint}>
            Si la desactivás, queda como borrador: solo lo ves vos hasta que lo publiques.
          </span>
        </span>
      </label>

      {formError && (
        <p role="alert" className={styles.formError}>
          {formError}
        </p>
      )}

      <div className={styles.actions}>
        <SubmitButton size="lg" loading={isPending} pendingLabel="Guardando...">
          Guardar producto
        </SubmitButton>
        <Button href={ADMIN_PRODUCTS_PATH} variant="secondary" size="lg" loading={isPending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
