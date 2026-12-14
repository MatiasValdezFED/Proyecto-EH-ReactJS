import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AdminProductListSkeleton from "./AdminProductListSkeleton";

describe("AdminProductListSkeleton (EH-71)", () => {
  it("avisa la carga a los lectores de pantalla y marca la región como ocupada", () => {
    const { container } = render(<AdminProductListSkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando productos");
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
  });

  it("no muestra el encabezado de la tienda mientras carga", () => {
    const { container } = render(<AdminProductListSkeleton />);
    expect(container.firstElementChild).toHaveAttribute("data-admin-screen");
  });
});
