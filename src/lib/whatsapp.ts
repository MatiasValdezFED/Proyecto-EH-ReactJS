import { WHATSAPP_PHONE } from "@/lib/config";
import { formatPrice } from "@/lib/format";
import { orderNumber, type OrderSummary } from "@/lib/orders";

/**
 * Texto del pedido para enviar al local por WhatsApp. No incluye el email ni el teléfono del
 * cliente: WhatsApp ya muestra su número. Si no dejó nombre, se omite la línea del nombre.
 */
export function buildWhatsAppOrderMessage(summary: OrderSummary): string {
  const lines = [
    `¡Hola! Hice el pedido #${orderNumber(summary.id)} en la web:`,
    ...summary.items.map(
      (item) => `- ${item.quantity} x ${item.title} (${formatPrice(item.subtotalCents)})`,
    ),
    `Total: ${formatPrice(summary.totalCents)}`,
  ];
  if (summary.customerName) lines.push(`Nombre: ${summary.customerName}`);
  return lines.join("\n");
}

/** Link que abre el chat del local con el pedido ya escrito. */
export function buildWhatsAppOrderUrl(summary: OrderSummary, phone = WHATSAPP_PHONE): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(buildWhatsAppOrderMessage(summary))}`;
}
