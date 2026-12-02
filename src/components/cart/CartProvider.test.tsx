import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import CartWidget from "@/components/layout/CartWidget";
import CartProvider, { useCart } from "./CartProvider";
import CartView from "./CartView";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));

const lana = {
  productId: "lana",
  title: "Lana fina 2-7",
  priceCents: 120000,
  imageUrl: "/images/logo.jpg",
  stock: 3,
};

describe("useCart", () => {
  it("lanza un error claro fuera del provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useCart())).toThrow(
      "useCart debe usarse dentro de <CartProvider>",
    );
  });

  it("informa cuántas unidades se agregaron y si se recortó por stock", () => {
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });

    let first;
    act(() => {
      first = result.current.addItem(lana, 2);
    });
    expect(first).toEqual({ added: 2, clamped: false, quantityInCart: 2 });

    let second;
    act(() => {
      second = result.current.addItem(lana, 5);
    });
    expect(second).toEqual({ added: 1, clamped: true, quantityInCart: 3 });
    expect(result.current.totalUnits).toBe(3);
  });

  it("informa added: 0 cuando el carrito ya tiene el máximo (EH-29)", () => {
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });

    act(() => {
      result.current.addItem(lana, 3);
    });
    let again;
    act(() => {
      again = result.current.addItem(lana, 1);
    });

    expect(again).toEqual({ added: 0, clamped: true, quantityInCart: 3 });
    expect(result.current.totalUnits).toBe(3);
  });
});

describe("carrito en la interfaz", () => {
  it("el contador del NavBar refleja las unidades y la vista permite eliminar", async () => {
    const user = userEvent.setup();
    function Harness() {
      const { addItem } = useCart();
      return (
        <>
          <button type="button" onClick={() => addItem(lana, 2)}>
            agregar
          </button>
          <CartWidget />
          <CartView />
        </>
      );
    }
    render(
      <CartProvider>
        <Harness />
      </CartProvider>,
    );

    expect(screen.getByText("No hay productos en el carrito")).toBeInTheDocument();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("0");

    await user.click(screen.getByRole("button", { name: "agregar" }));
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
    expect(screen.getByText(/Precio Total/)).toHaveTextContent("2.400,00");
    expect(screen.getByRole("link", { name: "Finalizar compra" })).toHaveAttribute(
      "href",
      "/checkout",
    );

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("0");
    expect(screen.getByRole("link", { name: "Ver productos" })).toHaveAttribute("href", "/");
  });
});
