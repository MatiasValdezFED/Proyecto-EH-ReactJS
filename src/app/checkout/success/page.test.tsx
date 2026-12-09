import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getOrderSummary } from "@/lib/order-summary";
import type { OrderSummary } from "@/lib/orders";
import { buildWhatsAppOrderMessage } from "@/lib/whatsapp";
import CheckoutSuccessPage from "./page";

// `redirect()` y `notFound()` de Next interrumpen el render lanzando un error; se simulan igual.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/lib/order-summary", () => ({ getOrderSummary: vi.fn() }));

const ID = "0a1b2c3d-1111-4222-8333-444455556666";
const summary: OrderSummary = {
  id: ID,
  customerName: "Ana Pérez",
  items: [
    { title: "Hilo rojo", quantity: 2, subtotalCents: 300000 },
    { title: "Lana gris", quantity: 1, subtotalCents: 550000 },
  ],
  totalCents: 850000,
};

const search = (order?: string) => ({ searchParams: Promise.resolve(order ? { order } : {}) });

describe("CheckoutSuccessPage", () => {
  beforeEach(() => vi.resetAllMocks());

  it("muestra el agradecimiento, el número de orden, el detalle y el total", async () => {
    vi.mocked(getOrderSummary).mockResolvedValue(summary);

    render(await CheckoutSuccessPage(search(ID)));

    expect(getOrderSummary).toHaveBeenCalledWith(ID);
    expect(screen.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeInTheDocument();
    expect(screen.getByText("#0a1b2c3d")).toBeInTheDocument();
    expect(screen.getByText(/2 x Hilo rojo/)).toBeInTheDocument();
    expect(screen.getByText(/1 x Lana gris/)).toBeInTheDocument();
    expect(screen.getByText(/\$\s*8\.500,00/)).toBeInTheDocument();
  });

  it("el número de orden y el total se destacan y el tilde animado es decorativo", async () => {
    vi.mocked(getOrderSummary).mockResolvedValue(summary);

    const { container } = render(await CheckoutSuccessPage(search(ID)));

    expect(screen.getByText("Total").parentElement).toHaveTextContent("8.500,00");
    expect(container.querySelector("svg[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("¡Gracias por tu compra!");
  });

  it("ofrece seguir comprando", async () => {
    vi.mocked(getOrderSummary).mockResolvedValue(summary);

    render(await CheckoutSuccessPage(search(ID)));

    expect(screen.getByRole("link", { name: "Seguir comprando" })).toHaveAttribute("href", "/");
  });

  it("el botón abre WhatsApp en una pestaña nueva con el pedido completo", async () => {
    vi.mocked(getOrderSummary).mockResolvedValue(summary);

    render(await CheckoutSuccessPage(search(ID)));

    const link = screen.getByRole("link", { name: "Enviar pedido por WhatsApp" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    const url = new URL(link.getAttribute("href") ?? "");
    expect(url.origin + url.pathname).toBe("https://wa.me/5493516104002");
    expect(url.searchParams.get("text")).toBe(buildWhatsAppOrderMessage(summary));
  });

  it("el mensaje no incluye el email ni el teléfono del cliente", async () => {
    vi.mocked(getOrderSummary).mockResolvedValue(summary);

    render(await CheckoutSuccessPage(search(ID)));

    const href = screen
      .getByRole("link", { name: "Enviar pedido por WhatsApp" })
      .getAttribute("href");
    const text = new URL(href ?? "").searchParams.get("text") ?? "";
    expect(text).not.toMatch(/@|tel|email/i);
  });

  it("una orden inexistente o un id inválido responde 404", async () => {
    vi.mocked(getOrderSummary).mockResolvedValue(null);

    await expect(CheckoutSuccessPage(search("no-es-uuid"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getOrderSummary).toHaveBeenCalledWith("no-es-uuid");
  });

  it("sin número de orden vuelve al catálogo", async () => {
    await expect(CheckoutSuccessPage(search())).rejects.toThrow("NEXT_REDIRECT:/");
    expect(getOrderSummary).not.toHaveBeenCalled();
  });
});
