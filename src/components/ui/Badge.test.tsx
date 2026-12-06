import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Badge from "./Badge";

describe("Badge", () => {
  it("muestra su texto con la variante neutra por defecto", () => {
    render(<Badge>Nuevo</Badge>);

    expect(screen.getByText("Nuevo")).toHaveAttribute("data-variant", "neutral");
  });

  it.each(["neutral", "brand", "accent", "success", "error", "warning"] as const)(
    "acepta la variante %s",
    (variant) => {
      render(<Badge variant={variant}>Etiqueta</Badge>);

      expect(screen.getByText("Etiqueta")).toHaveAttribute("data-variant", variant);
    },
  );

  it("pasa atributos HTML y className al elemento", () => {
    render(
      <Badge variant="error" className="extra" title="Sin unidades">
        Sin stock
      </Badge>,
    );
    const badge = screen.getByText("Sin stock");

    expect(badge).toHaveClass("extra");
    expect(badge).toHaveAttribute("title", "Sin unidades");
  });
});
