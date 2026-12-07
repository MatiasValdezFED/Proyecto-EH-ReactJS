import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import IconButton from "./IconButton";

describe("IconButton", () => {
  it("el nombre accesible sale de `label` y el ícono queda oculto a los lectores", () => {
    render(
      <IconButton label="Buscar">
        <svg data-testid="icono" />
      </IconButton>,
    );

    const button = screen.getByRole("button", { name: "Buscar" });
    expect(button).toHaveAttribute("type", "button");
    expect(screen.getByTestId("icono").closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("lleva `ui-button` para quedar fuera del estilo heredado de botones", () => {
    render(<IconButton label="Cerrar">x</IconButton>);

    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveClass("ui-button");
  });

  it("dispara onClick, respeta disabled y pasa atributos y ref", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    const { rerender } = render(
      <IconButton label="Abrir" ref={ref} aria-expanded={false} className="extra" onClick={onClick}>
        x
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Abrir" });

    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveClass("extra");
    expect(ref.current).toBe(button);

    rerender(
      <IconButton label="Abrir" disabled onClick={onClick}>
        x
      </IconButton>,
    );
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
