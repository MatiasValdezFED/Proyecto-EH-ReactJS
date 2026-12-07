import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockReducedMotion } from "@/components/motion/testing";
import ProductGallery from "./ProductGallery";

afterEach(() => vi.unstubAllGlobals());

const zoomButton = () => screen.getByRole("button", { name: "Ampliar la imagen de Lana fina" });

describe("ProductGallery (EH-52)", () => {
  it("muestra la imagen con su alt dentro de un botón de zoom sin activar", () => {
    render(<ProductGallery src="/images/products/lanas.svg" alt="Lana fina" />);

    expect(screen.getByRole("img", { name: "Lana fina" })).toBeInTheDocument();
    expect(zoomButton()).toHaveAttribute("aria-pressed", "false");
  });

  it("un toque (o clic) alterna el zoom y lo comunica con aria-pressed", async () => {
    const user = userEvent.setup();
    render(<ProductGallery src="/images/products/lanas.svg" alt="Lana fina" />);

    await user.click(zoomButton());
    expect(zoomButton()).toHaveAttribute("aria-pressed", "true");
    expect(zoomButton()).toHaveAttribute("data-zoomed", "true");

    await user.click(zoomButton());
    expect(zoomButton()).toHaveAttribute("aria-pressed", "false");
  });

  it("se puede usar con el teclado (Enter)", async () => {
    const user = userEvent.setup();
    render(<ProductGallery src="/images/products/lanas.svg" alt="Lana fina" />);

    zoomButton().focus();
    await user.keyboard("{Enter}");

    expect(zoomButton()).toHaveAttribute("aria-pressed", "true");
  });

  it("al sacar el mouse de la imagen el zoom se quita", async () => {
    const user = userEvent.setup();
    render(<ProductGallery src="/images/products/lanas.svg" alt="Lana fina" />);

    await user.click(zoomButton());
    await user.unhover(zoomButton());

    expect(zoomButton()).toHaveAttribute("aria-pressed", "false");
  });

  // Criterio de EH-52: con prefers-reduced-motion no hay zoom.
  it("con movimiento reducido muestra solo la imagen, sin botón ni zoom", () => {
    mockReducedMotion(true);
    render(<ProductGallery src="/images/products/lanas.svg" alt="Lana fina" />);

    expect(screen.getByRole("img", { name: "Lana fina" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
