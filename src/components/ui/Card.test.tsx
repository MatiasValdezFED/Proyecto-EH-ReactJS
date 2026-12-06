import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Card from "./Card";

describe("Card", () => {
  it("renderiza un <div> con relleno mediano y superficie blanca por defecto", () => {
    render(<Card data-testid="card">Contenido</Card>);
    const card = screen.getByTestId("card");

    expect(card.tagName).toBe("DIV");
    expect(card).toHaveTextContent("Contenido");
    expect(card).toHaveAttribute("data-padding", "md");
    expect(card).toHaveAttribute("data-tone", "surface");
    expect(card).not.toHaveAttribute("data-interactive");
  });

  it("permite cambiar el elemento con `as`", () => {
    render(
      <Card as="article" aria-label="Aguja">
        Aguja Crochet
      </Card>,
    );

    expect(screen.getByRole("article", { name: "Aguja" })).toBeInTheDocument();
  });

  it("acepta relleno, tono e interactividad", () => {
    render(
      <Card data-testid="card" padding="lg" tone="tint" interactive className="extra">
        x
      </Card>,
    );
    const card = screen.getByTestId("card");

    expect(card).toHaveAttribute("data-padding", "lg");
    expect(card).toHaveAttribute("data-tone", "tint");
    expect(card).toHaveAttribute("data-interactive", "true");
    expect(card).toHaveClass("extra");
  });
});
