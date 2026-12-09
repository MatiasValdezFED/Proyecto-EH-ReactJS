import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";
import { Button, Card, Container } from "@/components/ui";
import { formatPrice } from "@/lib/format";
import { getOrderSummary } from "@/lib/order-summary";
import { orderNumber } from "@/lib/orders";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "¡Gracias por tu compra!",
};

// La orden se lee de la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

type SuccessPageProps = {
  searchParams: Promise<{ order?: string | string[] }>;
};

export default async function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  const { order } = await searchParams;
  // Sin un número de orden no hay nada que mostrar: se vuelve al catálogo.
  if (typeof order !== "string" || order === "") {
    redirect("/");
  }

  // Un id que no es UUID o una orden inexistente no tienen página.
  const summary = await getOrderSummary(order);
  if (!summary) notFound();

  return (
    <main className={styles.page}>
      <Container size="narrow">
        <div className={styles.confirmation}>
          {/* Decorativo: el mensaje lo da el título. El tilde se dibuja solo sin movimiento reducido. */}
          <svg className={styles.check} viewBox="0 0 52 52" aria-hidden="true" focusable="false">
            <circle className={styles.checkCircle} cx="26" cy="26" r="24" />
            <path className={styles.checkMark} d="M14 27l8 8 16-17" />
          </svg>
          <h1 className={styles.title}>¡Gracias por tu compra!</h1>
          <p className={styles.order}>
            Número de orden:{" "}
            <strong className={styles.orderNumber}>#{orderNumber(summary.id)}</strong>
          </p>
        </div>

        <div className={styles.details}>
          <Card padding="lg">
            <ul className={styles.items} aria-label="Detalle del pedido">
              {summary.items.map((item, index) => (
                <li key={index} className={styles.item}>
                  <span>
                    {item.quantity} x {item.title}
                  </span>
                  <span className={styles.itemPrice}>{formatPrice(item.subtotalCents)}</span>
                </li>
              ))}
            </ul>
            <p className={styles.total}>
              <span>Total</span>
              <strong>{formatPrice(summary.totalCents)}</strong>
            </p>
          </Card>

          <section className={styles.whatsapp} aria-labelledby="whatsapp-title">
            <h2 id="whatsapp-title" className={styles.whatsappTitle}>
              Último paso
            </h2>
            <p className={styles.whatsappText}>
              Enviá el pedido por WhatsApp para coordinar el pago y el retiro.
            </p>
            <Button
              href={buildWhatsAppOrderUrl(summary)}
              size="lg"
              fullWidth
              className={styles.whatsappButton}
              target="_blank"
              rel="noopener noreferrer"
            >
              <FaWhatsapp aria-hidden="true" />
              Enviar pedido por WhatsApp
            </Button>
          </section>

          <Button href="/" variant="ghost" className={styles.continue}>
            Seguir comprando
          </Button>
        </div>
      </Container>
    </main>
  );
}
