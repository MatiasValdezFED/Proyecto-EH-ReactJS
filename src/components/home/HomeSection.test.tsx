import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomeSection from "./HomeSection";

describe("HomeSection", () => {
  it("es una región con el título como h2 y muestra su contenido", () => {
    render(
      <HomeSection id="catalogo" title="Todos los productos" description="Bajada">
        <p>Contenido</p>
      </HomeSection>,
    );

    const region = screen.getByRole("region", { name: "Todos los productos" });
    expect(region).toHaveAttribute("id", "catalogo");
    expect(screen.getByRole("heading", { level: 2, name: "Todos los productos" })).toBeVisible();
    expect(screen.getByText("Bajada")).toBeInTheDocument();
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("sin descripción no dibuja el párrafo", () => {
    const { container } = render(
      <HomeSection title="Título">
        <span />
      </HomeSection>,
    );

    expect(container.querySelector("p")).toBeNull();
  });
});
