import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ItemLoading from "./loading";

describe("ItemLoading (EH-52)", () => {
  it("sigue mostrando el indicador de carga", () => {
    render(<ItemLoading />);

    expect(screen.getByRole("status")).toHaveTextContent("Cargando");
  });

  // Regresión: sin este marcador el botón de WhatsApp subía 72 px al llegar el detalle (CLS 0,007).
  it("reserva el lugar de la barra de compra con un marcador oculto", () => {
    const { container } = render(<ItemLoading />);

    const marker = container.querySelector("[data-purchase-bar]");
    expect(marker).not.toBeNull();
    expect(marker).toHaveAttribute("hidden");
  });
});
