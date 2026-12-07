import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CatalogSkeleton from "./CatalogSkeleton";

describe("CatalogSkeleton (EH-51)", () => {
  it("avisa la carga a los lectores de pantalla y marca la región como ocupada", () => {
    const { container } = render(<CatalogSkeleton top="hero" />);

    expect(screen.getByRole("status")).toHaveTextContent("Cargando productos");
    expect(container.querySelector("main")).toHaveAttribute("aria-busy", "true");
  });

  it("replica la grilla del catálogo con el mismo número de tarjetas en cualquier variante", () => {
    for (const top of ["hero", "banner"] as const) {
      const { container, unmount } = render(<CatalogSkeleton top={top} />);

      const grid = container.querySelector(".productos__grid");
      expect(grid?.querySelectorAll("article")).toHaveLength(8);
      unmount();
    }
  });

  it("el contenido decorativo no se anuncia (aria-hidden) y no hay spinner", () => {
    const { container } = render(<CatalogSkeleton top="banner" />);

    expect(container.querySelector(".productos__grid")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".spinner-border")).toBeNull();
  });
});
