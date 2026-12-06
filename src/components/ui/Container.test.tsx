import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Container from "./Container";

describe("Container", () => {
  it("envuelve el contenido en un <div> de tamaño por defecto", () => {
    render(<Container data-testid="c">Hola</Container>);
    const container = screen.getByTestId("c");

    expect(container.tagName).toBe("DIV");
    expect(container).toHaveTextContent("Hola");
    expect(container).toHaveAttribute("data-size", "default");
  });

  it("permite elegir el elemento y el tamaño angosto", () => {
    render(
      <Container as="main" size="narrow" className="extra">
        Contenido
      </Container>,
    );
    const main = screen.getByRole("main");

    expect(main).toHaveAttribute("data-size", "narrow");
    expect(main).toHaveClass("extra");
  });
});
