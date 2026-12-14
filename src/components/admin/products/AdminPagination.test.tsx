import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AdminPagination from "./AdminPagination";

const filters = {
  query: "lana",
  category: "lanas" as const,
  status: undefined,
  sort: "name" as const,
};

describe("AdminPagination (EH-71)", () => {
  it("con una sola página no dibuja nada", () => {
    const { container } = render(<AdminPagination filters={filters} page={1} pageCount={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("en la primera página solo se puede ir a la siguiente", () => {
    render(<AdminPagination filters={filters} page={1} pageCount={3} />);
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeVisible();
    expect(screen.getByText("Página 1 de 3")).toBeVisible();
    expect(screen.queryByRole("link", { name: /Anterior/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Anterior/)).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: /Siguiente/ })).toHaveAttribute(
      "href",
      "/admin/productos?q=lana&category=lanas&sort=name&page=2",
    );
  });

  it("en el medio se puede ir para los dos lados y se conservan los filtros", () => {
    render(<AdminPagination filters={filters} page={2} pageCount={3} />);
    expect(screen.getByRole("link", { name: /Anterior/ })).toHaveAttribute(
      "href",
      "/admin/productos?q=lana&category=lanas&sort=name",
    );
    expect(screen.getByRole("link", { name: /Siguiente/ })).toHaveAttribute(
      "href",
      "/admin/productos?q=lana&category=lanas&sort=name&page=3",
    );
  });

  it("en la última página solo se puede volver", () => {
    render(<AdminPagination filters={filters} page={3} pageCount={3} />);
    expect(screen.queryByRole("link", { name: /Siguiente/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Siguiente/)).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("link", { name: /Anterior/ })).toHaveAttribute("rel", "prev");
  });

  it("volver a la página 1 deja la URL limpia", () => {
    render(
      <AdminPagination
        filters={{ query: undefined, category: undefined, status: undefined, sort: "recent" }}
        page={2}
        pageCount={2}
      />,
    );
    expect(screen.getByRole("link", { name: /Anterior/ })).toHaveAttribute(
      "href",
      "/admin/productos",
    );
  });
});
