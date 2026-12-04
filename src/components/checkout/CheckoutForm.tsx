"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { z } from "zod";
import { createOrder } from "@/app/checkout/actions";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@/lib/format";
import { orderInputSchema } from "@/lib/validation/order";

type FieldName = "firstName" | "lastName" | "phone" | "email" | "confirmEmail";
type FormValues = Record<FieldName, string>;
type FieldErrors = Partial<Record<string, string[]>>;

const emptyValues: FormValues = {
  lastName: "",
  firstName: "",
  phone: "",
  email: "",
  confirmEmail: "",
};

const FIELDS: { name: FieldName; label: string; required: boolean; type: string }[] = [
  { name: "lastName", label: "Apellido", required: false, type: "text" },
  { name: "firstName", label: "Nombre", required: false, type: "text" },
  { name: "phone", label: "Teléfono", required: true, type: "tel" },
  { name: "email", label: "Email", required: true, type: "email" },
  { name: "confirmEmail", label: "Repetí tu email", required: true, type: "email" },
];

const AUTOCOMPLETE: Record<FieldName, string> = {
  lastName: "family-name",
  firstName: "given-name",
  phone: "tel",
  email: "email",
  confirmEmail: "email",
};

/** Formulario de compra: valida en el cliente, envía el pedido con `createOrder` y vacía el carrito si salió bien. */
export default function CheckoutForm() {
  const { items, hydrated, totalCents, resetCart } = useCart();
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [isPending, startTransition] = useTransition();
  // `isPending` recién se refleja en el siguiente render: la referencia frena un doble clic inmediato.
  const submitting = useRef(false);

  if (completed) {
    return (
      <div className="cartActions">
        <h1>Procesando tu pedido...</h1>
      </div>
    );
  }

  // Mientras se lee el carrito guardado no hay que mostrar "Tu carrito está vacío".
  if (!hydrated) return null;

  if (items.length === 0) {
    return (
      <div className="cartActions">
        <h1>Tu carrito está vacío</h1>
        <Link className="carritoFinalizar" href="/">
          Ver productos
        </Link>
      </div>
    );
  }

  function handleChange(name: FieldName, value: string) {
    // El teléfono solo admite dígitos: se descartan los demás caracteres mientras se escribe.
    setValues((current) => ({
      ...current,
      [name]: name === "phone" ? value.replace(/\D/g, "") : value,
    }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    // Solo se envían producto y cantidad: los precios los calcula el servidor.
    const input = {
      ...values,
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    };

    const parsed = orderInputSchema.safeParse(input);
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      setFormError(null);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    submitting.current = true;
    startTransition(async () => {
      try {
        const result = await createOrder(parsed.data);
        if (result.ok) {
          setCompleted(true);
          resetCart();
          router.push(`/checkout/success?order=${encodeURIComponent(result.orderId)}`);
          return;
        }
        setFormError(result.message);
        setFieldErrors(result.fieldErrors ?? {});
      } catch {
        setFormError("No pudimos procesar tu pedido. Intentá de nuevo en unos minutos.");
      } finally {
        submitting.current = false;
      }
    });
  }

  return (
    <div className="checkout">
      <form className="checkoutForm" onSubmit={handleSubmit} noValidate>
        <h1 className="tituloCarrito">Finalizar compra</h1>

        {FIELDS.map(({ name, label, required, type }) => {
          const errors = fieldErrors[name];
          const errorId = `${name}-error`;
          return (
            <div key={name} className="checkoutField">
              <label htmlFor={name}>
                {label}
                {required && (
                  <span className="campoObligatorio" aria-hidden="true">
                    {" "}
                    *
                  </span>
                )}
              </label>
              <input
                id={name}
                name={name}
                type={type}
                inputMode={name === "phone" ? "numeric" : undefined}
                autoComplete={AUTOCOMPLETE[name]}
                required={required}
                value={values[name]}
                onChange={(event) => handleChange(name, event.target.value)}
                aria-invalid={errors ? true : undefined}
                aria-describedby={errors ? errorId : undefined}
                disabled={isPending}
              />
              {errors && (
                <p id={errorId} className="checkoutError">
                  {errors[0]}
                </p>
              )}
            </div>
          );
        })}

        {formError && (
          <p role="alert" className="checkoutError">
            {formError}
            {fieldErrors.items?.map((message) => ` ${message}`)}
          </p>
        )}

        <button type="submit" className="carritoFinalizar" disabled={isPending}>
          {isPending ? "Enviando..." : "Enviar información"}
        </button>
      </form>

      <section className="checkoutSummary" aria-label="Resumen de tu compra">
        <h2 className="resumen">Resumen de tu compra</h2>
        <ul className="articulosCarrito">
          {items.map((item) => (
            <li key={item.productId} className="articuloCarrito">
              <Image
                className="carritoImagen"
                src={item.imageUrl}
                alt={item.title}
                width={75}
                height={75}
              />
              <h3 className="artTitulo">{item.title}</h3>
              <p>Cantidad: {item.quantity}</p>
              <p>{formatPrice(item.priceCents * item.quantity)}</p>
            </li>
          ))}
        </ul>
        <h3>Total: {formatPrice(totalCents)}</h3>
      </section>
    </div>
  );
}
