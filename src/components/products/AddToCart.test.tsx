import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import CartWidget from "@/components/layout/CartWidget";
import type { ProductView } from "@/lib/products";
import { showToast } from "@/lib/toast";
import AddToCart from "./AddToCart";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));

const product: ProductView = {
  id: "lana",
  title: "Lana fina 2-7",
  description: "Lana x 100 g",
  priceCents: 120000,
  stock: 3,
  imageUrl: "/images/logo.jpg",
  category: "lanas",
};

function renderAddToCart() {
  return render(
    <CartProvider>
      <CartWidget />
      <AddToCart product={product} />
    </CartProvider>,
  );
}

const units = () => screen.getByLabelText("Unidades en el carrito");

describe("AddToCart", () => {
  beforeEach(() => {
    vi.mocked(showToast).mockClear();
  });

  it("agrega al carrito, actualiza el contador y ofrece los links", async () => {
    const user = userEvent.setup();
    renderAddToCart();

    await user.click(screen.getByRole("button", { name: "Agregar una unidad" }));
    await user.click(screen.getByRole("button", { name: "Agregar al carrito" }));

    expect(units()).toHaveTextContent("2");
    expect(showToast).toHaveBeenCalledExactlyOnceWith("Producto añadido", expect.any(String));
    expect(screen.getByRole("link", { name: "Ir al carrito" })).toHaveAttribute("href", "/cart");
    expect(screen.getByRole("link", { name: "Seguir comprando" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("button", { name: "Agregar al carrito" })).not.toBeInTheDocument();
  });

  it("avisa con otro toast cuando el carrito recorta la cantidad por stock", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartWidget />
        <AddToCart product={product} />
        <AddToCart product={product} />
      </CartProvider>,
    );

    // Primer contador: lleva el carrito al máximo (3 unidades).
    const [firstAdd, secondAdd] = screen.getAllByRole("button", { name: "Agregar al carrito" });
    const [firstMore] = screen.getAllByRole("button", { name: "Agregar una unidad" });
    await user.click(firstMore);
    await user.click(firstMore);
    await user.click(firstAdd);
    expect(units()).toHaveTextContent("3");

    // Segundo contador: pide una unidad más y el carrito la recorta.
    await user.click(secondAdd);
    expect(units()).toHaveTextContent("3");
    expect(showToast).toHaveBeenLastCalledWith(
      "Solo hay 3 unidades disponibles; tu carrito ya tiene el máximo",
      expect.any(String),
    );
  });

  // Regresión de EH-29: no se debe anunciar "Producto añadido" si el carrito no cambió.
  it("no muestra el toast de éxito si el carrito no cambió (added: 0)", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartWidget />
        <AddToCart product={product} />
        <AddToCart product={product} />
      </CartProvider>,
    );

    const [firstAdd, secondAdd] = screen.getAllByRole("button", { name: "Agregar al carrito" });
    const [firstMore] = screen.getAllByRole("button", { name: "Agregar una unidad" });
    await user.click(firstMore);
    await user.click(firstMore);
    await user.click(firstAdd); // lleva el carrito al máximo: único "Producto añadido" esperado
    await user.click(secondAdd); // no cambia nada

    expect(units()).toHaveTextContent("3");
    const messages = vi.mocked(showToast).mock.calls.map(([message]) => message);
    expect(messages).toEqual([
      "Producto añadido",
      "Solo hay 3 unidades disponibles; tu carrito ya tiene el máximo",
    ]);
  });
});
