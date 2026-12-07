import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ProductBreadcrumbs from "./ProductBreadcrumbs";

describe("ProductBreadcrumbs (EH-52)", () => {
  it("muestra Inicio › Categoría › Producto en una lista ordenada con nombre", () => {
    render(<ProductBreadcrumbs category="lenceria" title="Elástico para boxer" />);

    const nav = screen.getByRole("navigation", { name: "Migas de pan" });
    const items = within(nav).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Inicio",
      "Lencería",
      "Elástico para boxer",
    ]);
  });

  it("Inicio y la categoría son enlaces; el producto es la página actual y no es un enlace", () => {
    render(<ProductBreadcrumbs category="lenceria" title="Elástico para boxer" />);

    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Lencería" })).toHaveAttribute(
      "href",
      "/category/lenceria",
    );
    expect(screen.queryByRole("link", { name: "Elástico para boxer" })).toBeNull();
    expect(screen.getByText("Elástico para boxer")).toHaveAttribute("aria-current", "page");
  });
});
