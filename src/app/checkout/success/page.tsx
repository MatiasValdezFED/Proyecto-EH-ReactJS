import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { formatPrice } from "@/lib/format";
import { getOrderSummary } from "@/lib/order-summary";
import { orderNumber } from "@/lib/orders";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "¡Gracias por tu compra! | Entre Hilos Mercería",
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
    <div className="cartActions checkoutSuccess">
      <h1>¡Gracias por tu compra!</h1>
      <p className="order">
        Número de orden: <strong>#{orderNumber(summary.id)}</strong>
      </p>
      <ul className="orderSummary" aria-label="Detalle del pedido">
        {summary.items.map((item, index) => (
          <li key={index}>
            {item.quantity} x {item.title} <span>{formatPrice(item.subtotalCents)}</span>
          </li>
        ))}
      </ul>
      <p className="orderTotal">
        Total: <strong>{formatPrice(summary.totalCents)}</strong>
      </p>
      <p>Enviá el pedido por WhatsApp para coordinar el pago y el retiro.</p>
      <a
        className="carritoFinalizar"
        href={buildWhatsAppOrderUrl(summary)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Enviar pedido por WhatsApp
      </a>
      <Link className="carritoFinalizar" href="/">
        Seguir comprando
      </Link>
    </div>
  );
}
