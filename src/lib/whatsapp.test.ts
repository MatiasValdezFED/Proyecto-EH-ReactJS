import { describe, expect, it } from "vitest";
import { formatPrice } from "./format";
import type { OrderSummary } from "./orders";
import { buildWhatsAppOrderMessage, buildWhatsAppOrderUrl } from "./whatsapp";

const summary: OrderSummary = {
  id: "0a1b2c3d-1111-4222-8333-444455556666",
  customerName: "Ana Pérez",
  items: [
    { title: "Hilo rojo", quantity: 2, subtotalCents: 300000 },
    { title: "Lana gris", quantity: 1, subtotalCents: 550000 },
  ],
  totalCents: 850000,
};

describe("buildWhatsAppOrderMessage", () => {
  it("arma el mensaje con varios ítems, el total y el nombre", () => {
    expect(buildWhatsAppOrderMessage(summary)).toBe(
      [
        "¡Hola! Hice el pedido #0a1b2c3d en la web:",
        `- 2 x Hilo rojo (${formatPrice(300000)})`,
        `- 1 x Lana gris (${formatPrice(550000)})`,
        `Total: ${formatPrice(850000)}`,
        "Nombre: Ana Pérez",
      ].join("\n"),
    );
  });

  it("con el nombre vacío omite la línea del nombre", () => {
    const message = buildWhatsAppOrderMessage({ ...summary, customerName: "" });

    expect(message).not.toContain("Nombre:");
    expect(message.endsWith(`Total: ${formatPrice(850000)}`)).toBe(true);
  });

  it("usa solo los primeros 8 caracteres del id como número de orden", () => {
    expect(buildWhatsAppOrderMessage(summary)).toContain("#0a1b2c3d ");
    expect(buildWhatsAppOrderMessage(summary)).not.toContain(summary.id);
  });
});

describe("buildWhatsAppOrderUrl", () => {
  it("apunta al chat del local y codifica el texto", () => {
    const url = buildWhatsAppOrderUrl(summary, "5493510000000");

    expect(url.startsWith("https://wa.me/5493510000000?text=")).toBe(true);
    expect(url).not.toContain("\n");
  });

  it("los caracteres especiales (&, #, acentos, comillas) sobreviven a encodeURIComponent", () => {
    const special: OrderSummary = {
      ...summary,
      customerName: "José & Cía",
      items: [{ title: 'Cinta "100%" #5 ñandú', quantity: 1, subtotalCents: 1000 }],
    };

    const url = buildWhatsAppOrderUrl(special);
    const text = new URL(url).searchParams.get("text");

    // `&` y `#` no cortan la query ni abren un fragmento: el texto vuelve idéntico.
    expect(new URL(url).hash).toBe("");
    expect(text).toBe(buildWhatsAppOrderMessage(special));
    expect(text).toContain('Cinta "100%" #5 ñandú');
    expect(text).toContain("Nombre: José & Cía");
  });
});
