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
