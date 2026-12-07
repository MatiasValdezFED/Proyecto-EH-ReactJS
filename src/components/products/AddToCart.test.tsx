import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CartDrawer from "@/components/cart/CartDrawer";
import CartProvider from "@/components/cart/CartProvider";
import CartWidget from "@/components/layout/CartWidget";
import type { ProductView } from "@/lib/products";
import { showToast } from "@/lib/toast";
import AddToCart from "./AddToCart";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/item/lana" }));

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
      <CartDrawer />
    </CartProvider>,
  );
}

const units = () => screen.getByLabelText("Unidades en el carrito");

describe("AddToCart", () => {
  beforeEach(() => {
    vi.mocked(showToast).mockClear();
  });

  it("agrega al carrito, actualiza el contador y abre el mini-carrito en lugar del toast", async () => {
    const user = userEvent.setup();
    renderAddToCart();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Agregar una unidad" }));
    await user.click(screen.getByRole("button", { name: "Agregar al carrito" }));

    expect(units()).toHaveTextContent("2");
    expect(showToast).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: "Tu carrito" });
    expect(within(dialog).getByText("Lana fina 2-7")).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "Ver carrito" })).toHaveAttribute(
      "href",
      "/cart",
    );
  });

  it("al cerrar el mini-carrito el foco vuelve al botón de agregar", async () => {
    const user = userEvent.setup();
    renderAddToCart();

    const add = screen.getByRole("button", { name: "Agregar al carrito" });
    await user.click(add);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(add).toHaveFocus();
  });

  it("avisa con otro toast cuando el carrito recorta la cantidad por stock", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartWidget />
        <AddToCart product={product} />
        <AddToCart product={product} />
        <CartDrawer />
      </CartProvider>,
    );

    // Primer contador: lleva el carrito al máximo (3 unidades).
    const [firstAdd, secondAdd] = screen.getAllByRole("button", { name: "Agregar al carrito" });
    const [firstMore] = screen.getAllByRole("button", { name: "Agregar una unidad" });
    await user.click(firstMore);
    await user.click(firstMore);
    await user.click(firstAdd);
    expect(units()).toHaveTextContent("3");

    // Segundo contador: pide una unidad más y el carrito la recorta. El drawer abierto bloquea el
    // fondo (inert), así que se cierra antes.
    await user.keyboard("{Escape}");
    await user.click(secondAdd);
    expect(units()).toHaveTextContent("3");
    expect(showToast).toHaveBeenLastCalledWith(
      "Solo hay 3 unidades disponibles; tu carrito ya tiene el máximo",
      expect.any(String),
    );
  });

  // Regresión de EH-29: no se debe anunciar "Producto añadido" si el carrito no cambió.
  it("el único toast es el aviso de stock cuando el carrito no cambió (added: 0)", async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartWidget />
        <AddToCart product={product} />
        <AddToCart product={product} />
        <CartDrawer />
      </CartProvider>,
    );

    const [firstAdd, secondAdd] = screen.getAllByRole("button", { name: "Agregar al carrito" });
    const [firstMore] = screen.getAllByRole("button", { name: "Agregar una unidad" });
    await user.click(firstMore);
    await user.click(firstMore);
    await user.click(firstAdd); // lleva el carrito al máximo: ya no hay toast de éxito
    await user.keyboard("{Escape}");
    await user.click(secondAdd); // no cambia nada

    expect(units()).toHaveTextContent("3");
    const messages = vi.mocked(showToast).mock.calls.map(([message]) => message);
    expect(messages).toEqual(["Solo hay 3 unidades disponibles; tu carrito ya tiene el máximo"]);
  });
});
