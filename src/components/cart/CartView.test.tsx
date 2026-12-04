import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CART_STORAGE_KEY } from "./cartStorage";
import CartProvider from "./CartProvider";
import CartView from "./CartView";
import CartWidget from "@/components/layout/CartWidget";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));

const lana = {
  productId: "lana",
  title: "Lana fina 2-7",
  priceCents: 120000,
  imageUrl: "/images/logo.jpg",
  stock: 3,
  quantity: 1,
};
const aguja = {
  productId: "aguja",
  title: "Aguja de tejer",
  priceCents: 45050,
  imageUrl: "/images/logo.jpg",
  stock: 10,
  quantity: 2,
};

function seed(items: (typeof lana)[]) {
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items }));
}

function renderCart() {
  const user = userEvent.setup();
  const view = render(
    <CartProvider>
      <CartWidget />
      <CartView />
    </CartProvider>,
  );
  return { user, ...view };
}

const sumar = (title: string) =>
  screen.getByRole("button", { name: `Sumar una unidad de ${title}` });
const restar = (title: string) =>
  screen.getByRole("button", { name: `Restar una unidad de ${title}` });

describe("CartView: editar cantidades (EH-34)", () => {
  it("el + suma una unidad y actualiza subtotal, total y contador al instante", async () => {
    seed([lana, aguja]);
    const { user } = renderCart();

    expect(screen.getByText("Subtotal: $ 1.200,00")).toBeInTheDocument();
    expect(screen.getByText(/Precio Total/)).toHaveTextContent("2.101,00");

    await user.click(sumar("Lana fina 2-7"));

    expect(screen.getByText("Subtotal: $ 2.400,00")).toBeInTheDocument();
    expect(screen.getByText(/Precio Total/)).toHaveTextContent("3.301,00");
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("4");
  });

  it("el − resta una unidad", async () => {
    seed([aguja]);
    const { user } = renderCart();

    await user.click(restar("Aguja de tejer"));

    expect(screen.getByText("Subtotal: $ 450,50")).toBeInTheDocument();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("1");
  });

  it("el − se deshabilita en 1 y el producto no se elimina", async () => {
    seed([lana]);
    const { user } = renderCart();

    expect(restar("Lana fina 2-7")).toBeDisabled();
    await user.click(restar("Lana fina 2-7"));
    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  it("el + se deshabilita al llegar al stock", async () => {
    seed([{ ...lana, quantity: 2 }]);
    const { user } = renderCart();

    await user.click(sumar("Lana fina 2-7"));

    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("3");
    expect(sumar("Lana fina 2-7")).toBeDisabled();
  });

  it("los cambios sobreviven a la recarga (EH-28)", async () => {
    seed([lana]);
    const first = renderCart();
    await first.user.click(sumar("Lana fina 2-7"));
    first.unmount();

    renderCart();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
    expect(screen.getByText("Subtotal: $ 2.400,00")).toBeInTheDocument();
  });
});
