import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const adjustStock = vi.fn();
const showToast = vi.fn();
vi.mock("@/app/admin/(panel)/productos/actions", () => ({
  adjustStock: (...args: unknown[]) => adjustStock(...args),
}));
vi.mock("@/lib/toast", () => ({ showToast: (...args: unknown[]) => showToast(...args) }));

import StockAdjuster from "./StockAdjuster";

const setup = (stock = 5) => {
  render(<StockAdjuster productId="p1" title="Lana merino" stock={stock} />);
  return {
    minus: () => screen.getByRole("button", { name: "Restar una unidad de Lana merino" }),
    plus: () => screen.getByRole("button", { name: "Sumar una unidad a Lana merino" }),
    input: () => screen.getByRole("textbox", { name: "Stock de Lana merino" }),
  };
};

beforeEach(() => {
  vi.clearAllMocks();
  adjustStock.mockResolvedValue({ ok: true, stock: 6 });
});

describe("StockAdjuster (EH-73)", () => {
  it("muestra el stock actual", () => {
    const { input } = setup(5);
    expect(input()).toHaveValue("5");
  });

  it("+ suma una unidad sin abrir el formulario y muestra lo que confirma el servidor", async () => {
    const user = userEvent.setup();
    const { plus, input } = setup(5);
    await user.click(plus());

    expect(adjustStock).toHaveBeenCalledWith({
      id: "p1",
      change: { kind: "delta", delta: 1 },
    });
    await waitFor(() => expect(input()).toHaveValue("6"));
    expect(screen.getByRole("status")).toHaveTextContent("Stock de Lana merino: 6.");
  });

  it("− resta una unidad", async () => {
    const user = userEvent.setup();
    adjustStock.mockResolvedValue({ ok: true, stock: 4 });
    const { minus, input } = setup(5);
    await user.click(minus());

    expect(adjustStock).toHaveBeenCalledWith({ id: "p1", change: { kind: "delta", delta: -1 } });
    await waitFor(() => expect(input()).toHaveValue("4"));
  });

  it("sin unidades no se puede restar más", () => {
    const { minus } = setup(0);
    expect(minus()).toBeDisabled();
  });

  it("escribir un número y apretar Enter fija ese stock", async () => {
    const user = userEvent.setup();
    adjustStock.mockResolvedValue({ ok: true, stock: 40 });
    const { input } = setup(5);
    await user.clear(input());
    await user.type(input(), "40{Enter}");

    expect(adjustStock).toHaveBeenCalledTimes(1);
    expect(adjustStock).toHaveBeenCalledWith({ id: "p1", change: { kind: "set", value: 40 } });
    await waitFor(() => expect(input()).toHaveValue("40"));
  });

  it("también aplica el número al salir del campo", async () => {
    const user = userEvent.setup();
    adjustStock.mockResolvedValue({ ok: true, stock: 9 });
    const { input } = setup(5);
    await user.clear(input());
    await user.type(input(), "9");
    await user.tab();

    expect(adjustStock).toHaveBeenCalledWith({ id: "p1", change: { kind: "set", value: 9 } });
  });

  it("si el número no cambió no llama al servidor", async () => {
    const user = userEvent.setup();
    const { input } = setup(5);
    await user.click(input());
    await user.tab();
    expect(adjustStock).not.toHaveBeenCalled();
  });

  it("rechaza lo que no es un entero de 0 en adelante, avisa y vuelve al valor anterior", async () => {
    const user = userEvent.setup();
    const { input } = setup(5);
    for (const bad of ["-3", "2,5", "abc", ""]) {
      await user.clear(input());
      if (bad) await user.type(input(), bad);
      await user.tab();
      expect(input(), bad).toHaveValue("5");
    }
    expect(adjustStock).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith(
      expect.stringContaining("número entero"),
      expect.any(String),
    );
  });

  it("si el servidor rechaza el ajuste avisa y deja el valor que tenía", async () => {
    const user = userEvent.setup();
    adjustStock.mockResolvedValue({ ok: false, message: "Este producto ya no existe." });
    const { plus, input } = setup(5);
    await user.click(plus());

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith("Este producto ya no existe.", expect.any(String)),
    );
    expect(input()).toHaveValue("5");
    expect(plus()).toBeEnabled();
  });

  it("si se cae la conexión avisa y deja el valor que tenía", async () => {
    const user = userEvent.setup();
    adjustStock.mockRejectedValue(new Error("network"));
    const { plus, input } = setup(5);
    await user.click(plus());

    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith(
        expect.stringContaining("conectar"),
        expect.any(String),
      ),
    );
    expect(input()).toHaveValue("5");
  });

  it("mientras espera no manda dos pedidos: los botones se bloquean", async () => {
    const user = userEvent.setup();
    let finish: (value: unknown) => void = () => undefined;
    adjustStock.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { plus, minus, input } = setup(5);
    await user.dblClick(plus());

    expect(adjustStock).toHaveBeenCalledTimes(1);
    expect(plus()).toBeDisabled();
    expect(minus()).toBeDisabled();
    expect(input()).toBeDisabled();
    await act(async () => finish({ ok: true, stock: 6 }));
    expect(plus()).toBeEnabled();
  });
});
