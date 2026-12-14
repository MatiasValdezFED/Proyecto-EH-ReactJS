import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EmptyState from "./EmptyState";

describe("EmptyState (EH-68)", () => {
  it("explica qué falta con un título y un texto", () => {
    render(<EmptyState title="Sin productos" text="Cargá el primero." />);
    expect(screen.getByRole("heading", { level: 2, name: "Sin productos" })).toBeVisible();
    expect(screen.getByText("Cargá el primero.")).toBeVisible();
  });

  it("muestra la acción sugerida cuando se pasa", () => {
    render(
      <EmptyState title="Sin productos" text="Cargá el primero.">
        <a href="/admin/productos/nuevo">Cargar producto</a>
      </EmptyState>,
    );
    expect(screen.getByRole("link", { name: "Cargar producto" })).toBeVisible();
  });
});
