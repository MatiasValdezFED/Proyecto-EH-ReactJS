import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ErrorPage from "./error";

describe("error.tsx", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("muestra el mensaje de error y no un spinner", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(<ErrorPage error={new globalThis.Error("db caída")} retry={vi.fn()} />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("No pudimos cargar los productos")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("llama a retry al hacer clic en Reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();
    render(<ErrorPage error={new globalThis.Error("db caída")} retry={retry} />);

    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("registra el error en la consola", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new globalThis.Error("db caída");
    render(<ErrorPage error={error} retry={vi.fn()} />);

    expect(spy).toHaveBeenCalledWith(error);
  });
});
