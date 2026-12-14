import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SubmitButton from "./SubmitButton";

describe("SubmitButton (EH-68)", () => {
  it("es un botón de envío", () => {
    render(<SubmitButton>Guardar</SubmitButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toHaveAttribute("type", "submit");
  });

  it("envía el formulario al tocarlo", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <SubmitButton>Guardar</SubmitButton>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("con `loading` se bloquea, muestra el texto de espera y avisa que está ocupado", () => {
    render(
      <SubmitButton loading pendingLabel="Guardando...">
        Guardar
      </SubmitButton>,
    );
    const button = screen.getByRole("button", { name: "Guardando..." });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("con `loading` y sin texto de espera conserva el texto", () => {
    render(<SubmitButton loading>Guardar</SubmitButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeDisabled();
  });

  it("no bloquea el envío con un onSubmit propio mientras no esté cargando", () => {
    render(<SubmitButton>Guardar</SubmitButton>);
    expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();
  });
});
