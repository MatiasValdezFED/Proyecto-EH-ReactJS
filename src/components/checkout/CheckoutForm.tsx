"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { z } from "zod";
import { createOrder } from "@/app/checkout/actions";
import CartNotice from "@/components/cart/CartNotice";
import { useCart } from "@/components/cart/CartProvider";
import { useCartRevalidation } from "@/components/cart/useCartRevalidation";
import { Button, Card, Container } from "@/components/ui";
import { orderInputSchema } from "@/lib/validation/order";
import CheckoutField from "./CheckoutField";
import CheckoutSummary from "./CheckoutSummary";
import styles from "./CheckoutForm.module.css";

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

/**
 * Formulario de compra: valida en el cliente con el mismo esquema que el servidor, envía el pedido
 * con `createOrder` y vacía el carrito si salió bien. Cada campo muestra su error o su "correcto"
 * apenas la persona lo deja (al salir del campo) y se actualiza mientras escribe; al enviar se
 * muestran todos. El resumen va al lado (escritorio) o arriba y plegable (mobile).
 */
export default function CheckoutForm() {
  const { items, hydrated, totalCents, resetCart, revalidateCart } = useCart();
  const checking = useCartRevalidation("checkout");
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  // Errores que devolvió el servidor: se quitan de un campo apenas la persona lo edita.
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [isPending, startTransition] = useTransition();
  // `isPending` recién se refleja en el siguiente render: la referencia frena un doble clic inmediato.
  const submitting = useRef(false);

  // Solo se envían producto y cantidad: los precios los calcula el servidor.
  const orderItems = useMemo(
    () => items.map(({ productId, quantity }) => ({ productId, quantity })),
    [items],
  );

  // Validación en vivo con el esquema de Zod del servidor: es la única fuente de los mensajes.
  const liveErrors = useMemo<FieldErrors>(() => {
    const parsed = orderInputSchema.safeParse({ ...values, items: orderItems });
    return parsed.success ? {} : z.flattenError(parsed.error).fieldErrors;
  }, [values, orderItems]);

  if (completed) {
    return (
      <main className={styles.page}>
        <Container size="narrow">
          <Card padding="lg" className={styles.message}>
            <h1 className={styles.messageTitle} role="status">
              Procesando tu pedido...
            </h1>
          </Card>
        </Container>
      </main>
    );
  }

  // Mientras se lee el carrito guardado no hay que mostrar "Tu carrito está vacío", pero el `main`
  // reserva el alto de la pantalla: sin él el footer salta al llegar el contenido (CLS).
  if (!hydrated) return <main className={styles.page} aria-busy="true" />;

  if (items.length === 0) {
    return (
      <main className={styles.page}>
        <Container size="narrow">
          <CartNotice />
          <Card padding="lg" tone="tint" className={styles.message}>
            <h1 className={styles.messageTitle}>Tu carrito está vacío</h1>
            <p className={styles.messageText}>Agregá productos para poder finalizar la compra.</p>
            <Button href="/" size="lg">
              Ver productos
            </Button>
          </Card>
        </Container>
      </main>
    );
  }

  function handleChange(name: FieldName, value: string) {
    // El teléfono solo admite dígitos: se descartan los demás caracteres mientras se escribe.
    setValues((current) => ({
      ...current,
      [name]: name === "phone" ? value.replace(/\D/g, "") : value,
    }));
    setServerErrors((current) => {
      if (!current[name]) return current;
      const rest = { ...current };
      delete rest[name];
      return rest;
    });
  }

  function handleBlur(name: FieldName) {
    setTouched((current) => (current[name] ? current : { ...current, [name]: true }));
  }

  function errorFor(name: FieldName): string | undefined {
    const live = touched[name] || submitted ? liveErrors[name]?.[0] : undefined;
    return serverErrors[name]?.[0] ?? live;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    setSubmitted(true);
    setFormError(null);

    const parsed = orderInputSchema.safeParse({ ...values, items: orderItems });
    if (!parsed.success) {
      setServerErrors({});
      // El foco va al primer campo con error para que se vea (y se lea) qué corregir.
      const firstInvalid = FIELDS.find(
        ({ name }) => z.flattenError(parsed.error).fieldErrors[name],
      );
      if (firstInvalid) document.getElementById(firstInvalid.name)?.focus();
      return;
    }

    setServerErrors({});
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
        // El producto se nombra con lo que hay en el carrito: el servidor no revela datos de un
        // producto oculto.
        const gone = items.find((item) => item.productId === result.unavailableProductId);
        setFormError(
          gone ? `"${gone.title}" ya no está disponible. Revisá tu carrito.` : result.message,
        );
        setServerErrors(result.fieldErrors ?? {});
        // Algo cambió desde que se abrió la pantalla: se corrige el carrito y se avisa.
        if (!result.fieldErrors) void revalidateCart(items);
      } catch {
        setFormError("No pudimos procesar tu pedido. Intentá de nuevo en unos minutos.");
      } finally {
        submitting.current = false;
      }
    });
  }

  return (
    <main className={styles.page} aria-busy={checking || undefined}>
      <Container>
        <header className={styles.header}>
          <h1 className={styles.title}>Finalizar compra</h1>
          <p className={styles.subtitle}>
            Completá tus datos para confirmar el pedido. Los campos con{" "}
            <span aria-hidden="true">*</span>
            <span className="sr-only">asterisco</span> son obligatorios.
          </p>
        </header>

        {checking && (
          <p className={styles.checking} role="status">
            Revisando tu carrito…
          </p>
        )}
        <CartNotice />

        <div className={styles.layout} data-checking={checking || undefined}>
          <div className={styles.summary}>
            <CheckoutSummary items={items} totalCents={totalCents} />
          </div>

          <Card as="div" padding="md" className={styles.formCard}>
            <form onSubmit={handleSubmit} noValidate>
              {FIELDS.map(({ name, label, required, type }) => {
                const error = errorFor(name);
                return (
                  <CheckoutField
                    key={name}
                    name={name}
                    label={label}
                    required={required}
                    type={type}
                    inputMode={name === "phone" ? "numeric" : undefined}
                    autoComplete={AUTOCOMPLETE[name]}
                    value={values[name]}
                    error={error}
                    valid={
                      !error &&
                      (touched[name] === true || submitted) &&
                      values[name] !== "" &&
                      !liveErrors[name]
                    }
                    disabled={isPending}
                    onChange={(value) => handleChange(name, value)}
                    onBlur={() => handleBlur(name)}
                  />
                );
              })}

              {formError && (
                <p role="alert" className={styles.formError}>
                  {formError}
                  {serverErrors.items?.map((message) => ` ${message}`)}
                </p>
              )}

              <Button type="submit" size="lg" fullWidth loading={isPending}>
                {isPending ? "Enviando..." : "Enviar información"}
              </Button>
            </form>
          </Card>
        </div>
      </Container>
    </main>
  );
}
