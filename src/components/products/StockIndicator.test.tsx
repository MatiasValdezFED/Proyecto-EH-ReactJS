import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD } from "@/lib/config";
import StockIndicator from "./StockIndicator";

describe("StockIndicator (EH-52)", () => {
  it("con stock suficiente dice 'Disponible'", () => {
    render(<StockIndicator stock={LOW_STOCK_THRESHOLD + 1} />);

    expect(screen.getByText("Disponible")).toBeInTheDocument();
    expect(screen.queryByText("Últimas unidades")).toBeNull();
  });

  it("con pocas unidades usa el mismo texto que las tarjetas e indica cuántas quedan", () => {
    render(<StockIndicator stock={3} />);

    expect(screen.getByText("Últimas unidades")).toBeInTheDocument();
    expect(screen.getByText("Quedan 3")).toBeInTheDocument();
  });

  it("con una sola unidad lo dice en singular", () => {
    render(<StockIndicator stock={1} />);

    expect(screen.getByText("Queda 1")).toBeInTheDocument();
  });

  it("sin stock dice 'Sin stock'", () => {
    render(<StockIndicator stock={0} />);

    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(screen.queryByText("Disponible")).toBeNull();
  });
});
