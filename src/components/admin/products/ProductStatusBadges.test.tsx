import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD } from "@/lib/config";
import { PublishedBadge, StockBadge } from "./ProductStatusBadges";

describe("StockBadge (EH-71)", () => {
  it("sin unidades dice 'Agotado' en rojo", () => {
    render(<StockBadge stock={0} />);
    expect(screen.getByText("Agotado")).toHaveAttribute("data-variant", "error");
  });

  it.each([1, LOW_STOCK_THRESHOLD])("con %i unidad(es) dice 'Stock bajo' en aviso", (stock) => {
    render(<StockBadge stock={stock} />);
    expect(screen.getByText("Stock bajo")).toHaveAttribute("data-variant", "warning");
    expect(screen.queryByText("Agotado")).not.toBeInTheDocument();
  });

  it("con stock suficiente no muestra nada", () => {
    const { container } = render(<StockBadge stock={LOW_STOCK_THRESHOLD + 1} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("PublishedBadge (EH-71)", () => {
  it("distingue 'Publicado' de 'Oculto'", () => {
    const { rerender } = render(<PublishedBadge published />);
    expect(screen.getByText("Publicado")).toHaveAttribute("data-variant", "success");
    rerender(<PublishedBadge published={false} />);
    expect(screen.getByText("Oculto")).toHaveAttribute("data-variant", "neutral");
  });
});
