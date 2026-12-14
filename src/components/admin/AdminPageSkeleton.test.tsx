import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AdminPageSkeleton from "./AdminPageSkeleton";

describe("AdminPageSkeleton (EH-68)", () => {
  it("avisa la carga a los lectores de pantalla y marca la región como ocupada", () => {
    const { container } = render(<AdminPageSkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando");
    expect(container.firstElementChild).toHaveAttribute("aria-busy", "true");
  });

  it("se marca como pantalla del panel: no muestra el encabezado de la tienda mientras carga", () => {
    const { container } = render(<AdminPageSkeleton />);
    expect(container.firstElementChild).toHaveAttribute("data-admin-screen");
  });
});
