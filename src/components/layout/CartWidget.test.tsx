import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import CartProvider, { useCart } from "@/components/cart/CartProvider";
import { CART_STORAGE_KEY } from "@/components/cart/cartStorage";
import CartWidget from "./CartWidget";

const ITEM = {
  productId: "p1",
  title: "Lana",
  priceCents: 1000,
  imageUrl: "/images/products/lana.svg",
  stock: 10,
};

function AddButton() {
  const { addItem } = useCart();
  return (
    <button type="button" onClick={() => addItem(ITEM, 1)}>
      Sumar
    </button>
  );
}

function renderWidget() {
  return render(
    <CartProvider>
      <CartWidget />
      <AddButton />
    </CartProvider>,
  );
}

describe("CartWidget", () => {
  it("muestra el total de unidades del carrito guardado, sin animarlo al cargar la página", () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ items: [{ ...ITEM, quantity: 3 }] }),
    );
    renderWidget();

    const badge = screen.getByLabelText("Unidades en el carrito");
    expect(badge).toHaveTextContent("3");
    expect(badge).toHaveAttribute("data-animate", "false");
  });

  it("con el carrito vacío muestra 0", () => {
    renderWidget();

    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("0");
  });

  it("cuando el total cambia, el número se actualiza y se anima", async () => {
    const user = userEvent.setup();
    renderWidget();
    const before = screen.getByLabelText("Unidades en el carrito");

    await user.click(screen.getByRole("button", { name: "Sumar" }));

    const after = screen.getByLabelText("Unidades en el carrito");
    expect(after).toHaveTextContent("1");
    expect(after).toHaveAttribute("data-animate", "true");
    // Se vuelve a montar (clave nueva): así el navegador reinicia la animación.
    expect(after).not.toBe(before);
  });

  it("si el total no cambia, no se vuelve a montar", async () => {
    const user = userEvent.setup();
    const { rerender } = renderWidget();
    await user.click(screen.getByRole("button", { name: "Sumar" }));
    const badge = screen.getByLabelText("Unidades en el carrito");

    rerender(
      <CartProvider>
        <CartWidget />
        <AddButton />
      </CartProvider>,
    );

    expect(screen.getByLabelText("Unidades en el carrito")).toBe(badge);
  });

  it("el ícono del carrito no se anuncia (el enlace que lo contiene da el nombre)", () => {
    const { container } = renderWidget();

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
