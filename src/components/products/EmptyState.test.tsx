import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import EmptyState from "./EmptyState";

describe("EmptyState", () => {
  it("muestra el mensaje y, si se pide, el link al catálogo completo", () => {
    render(<EmptyState message="Todavía no hay productos en esta categoría." showCatalogLink />);
    expect(screen.getByText("Todavía no hay productos en esta categoría.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver el catálogo completo" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("no muestra el link por defecto", () => {
    render(<EmptyState message="Todavía no hay productos." />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("muestra la línea de apoyo cuando se la pasa", () => {
    render(<EmptyState message="No encontramos productos" hint="Probá con otra palabra." />);
    expect(screen.getByText("Probá con otra palabra.")).toBeInTheDocument();
  });

  it("ofrece la acción para salir del estado vacío", () => {
    render(
      <EmptyState
        message="Sin resultados"
        action={{ href: "/?sort=price-asc", label: "Limpiar" }}
      />,
    );
    expect(screen.getByRole("link", { name: "Limpiar" })).toHaveAttribute(
      "href",
      "/?sort=price-asc",
    );
  });

  it("la ilustración es decorativa: no aparece como imagen para los lectores de pantalla", () => {
    const { container } = render(<EmptyState message="Todavía no hay productos." />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  // Regresión de EH-32: el estado vacío es explícito, nunca un spinner (role=status) infinito.
  it("no es un indicador de carga", () => {
    render(<EmptyState message="Todavía no hay productos." />);
    expect(screen.queryByRole("status")).toBeNull();
  });
});
