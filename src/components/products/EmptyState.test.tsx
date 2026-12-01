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
});
