import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PageHeader from "./PageHeader";

describe("PageHeader (EH-68)", () => {
  it("es el h1 de la pantalla, con su explicación", () => {
    render(<PageHeader title="Inicio" text="Así está tu tienda hoy." />);
    expect(screen.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
    expect(screen.getByText("Así está tu tienda hoy.")).toBeVisible();
  });

  it("la explicación es opcional", () => {
    render(<PageHeader title="Inicio" />);
    expect(screen.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

describe("PageHeader con acción", () => {
  it("muestra la acción principal junto al título", () => {
    render(<PageHeader title="Mis productos" actions={<a href="/x">Cargar producto</a>} />);
    expect(screen.getByRole("link", { name: "Cargar producto" })).toBeVisible();
  });
});
