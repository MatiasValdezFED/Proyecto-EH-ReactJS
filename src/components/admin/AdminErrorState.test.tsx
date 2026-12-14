import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminErrorState from "./AdminErrorState";

let consoleError: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => consoleError.mockRestore());

describe("AdminErrorState (EH-68)", () => {
  it("avisa con un mensaje simple, sin detalles técnicos", () => {
    render(<AdminErrorState error={new Error("connection refused 10.0.0.1")} retry={() => {}} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("No pudimos cargar esta pantalla");
    expect(alert).not.toHaveTextContent("connection refused");
  });

  it("deja el error en la consola para quien lo investigue", () => {
    const error = new Error("falló");
    render(<AdminErrorState error={error} retry={() => {}} />);
    expect(consoleError).toHaveBeenCalledWith(error);
  });

  it("permite reintentar", async () => {
    const retry = vi.fn();
    render(<AdminErrorState error={new Error("x")} retry={retry} />);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
