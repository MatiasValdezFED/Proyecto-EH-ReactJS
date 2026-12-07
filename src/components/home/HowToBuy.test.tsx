import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HowToBuy, { HOW_TO_BUY_STEPS } from "./HowToBuy";

describe("HowToBuy", () => {
  it("son 3 pasos numerados, en orden", () => {
    render(<HowToBuy />);

    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(3);
    expect(
      steps.map((step) => within(step).getByRole("heading", { level: 3 }).textContent),
    ).toEqual(["Elegí tus productos", "Armá el pedido", "Envialo por WhatsApp"]);
    expect(screen.getByRole("list").tagName).toBe("OL");
  });

  // Criterio de EH-50: nada inventado. El flujo real es carrito → checkout → WhatsApp; no hay envíos,
  // pagos online ni plazos, así que el texto no los menciona.
  it("no promete envíos, pagos online, plazos ni descuentos", () => {
    const text = HOW_TO_BUY_STEPS.map(({ title, text }) => `${title} ${text}`).join(" ");

    expect(text).not.toMatch(/env[ií]o|gratis|cuotas|tarjeta|descuento|oferta|24 ?h|d[ií]as/i);
    expect(text).toMatch(/WhatsApp/);
    expect(text).toMatch(/retiro/);
  });
});
