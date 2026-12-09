import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockReducedMotion } from "@/components/motion/testing";
import { showToast } from "@/lib/toast";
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

/** La tarjeta de un producto: ahí viven su precio por unidad y su subtotal. */
const fila = (title: string) =>
  screen.getByRole("heading", { name: title }).closest("article") as HTMLElement;
/**
 * Simula el fin de una animación CSS. jsdom hace que React escuche el nombre con prefijo
 * (`webkitAnimationEnd`), así que se disparan los dos: un navegador real manda solo uno.
 */
function terminarAnimacion(element: Element) {
  fireEvent(element, new Event("animationend", { bubbles: true }));
  fireEvent(element, new Event("webkitAnimationEnd", { bubbles: true }));
}
const total = () => screen.getByText("Total").parentElement as HTMLElement;

beforeEach(() => {
  window.localStorage.clear();
  mockReducedMotion(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.mocked(showToast).mockClear();
});

const sumar = (title: string) =>
  screen.getByRole("button", { name: `Sumar una unidad de ${title}` });
const restar = (title: string) =>
  screen.getByRole("button", { name: `Restar una unidad de ${title}` });

describe("CartView: editar cantidades (EH-34)", () => {
  it("el + suma una unidad y actualiza subtotal, total y contador al instante", async () => {
    seed([lana, aguja]);
    const { user } = renderCart();

    expect(within(fila("Lana fina 2-7")).getByText("$ 1.200,00")).toBeInTheDocument();
    expect(total()).toHaveTextContent("2.101,00");

    await user.click(sumar("Lana fina 2-7"));

    expect(within(fila("Lana fina 2-7")).getByText("$ 2.400,00")).toBeInTheDocument();
    expect(total()).toHaveTextContent("3.301,00");
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("4");
  });

  it("el − resta una unidad", async () => {
    seed([aguja]);
    const { user } = renderCart();

    await user.click(restar("Aguja de tejer"));

    expect(within(fila("Aguja de tejer")).getByText("$ 450,50")).toBeInTheDocument();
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
    expect(within(fila("Lana fina 2-7")).getByText("$ 2.400,00")).toBeInTheDocument();
  });
});

describe("CartView: resumen y acciones (EH-53)", () => {
  it("muestra el precio por unidad, el subtotal por producto y el resumen con las unidades y el total", () => {
    seed([lana, aguja]);
    renderCart();

    expect(
      within(fila("Aguja de tejer")).getByText(/Precio por unidad: \$\s*450,50/),
    ).toBeVisible();
    const resumen = screen.getByRole("complementary", { name: "Resumen del carrito" });
    expect(within(resumen).getByText("3 unidades")).toBeInTheDocument();
    expect(within(resumen).getByText("Total").parentElement).toHaveTextContent("2.101,00");
  });

  it("lleva a finalizar la compra, a seguir comprando y permite vaciar el carrito", async () => {
    seed([lana]);
    const { user } = renderCart();

    expect(screen.getByRole("link", { name: "Finalizar compra" })).toHaveAttribute(
      "href",
      "/checkout",
    );
    expect(screen.getByRole("link", { name: "Seguir comprando" })).toHaveAttribute("href", "/");

    await user.click(screen.getByRole("button", { name: "Vaciar carrito" }));

    expect(screen.getByRole("heading", { name: "Tu carrito está vacío" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver productos" })).toHaveAttribute("href", "/");
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("0");
  });

  it("avisa cuando un producto llegó al máximo disponible", () => {
    seed([{ ...lana, quantity: 3 }]);
    renderCart();

    expect(within(fila("Lana fina 2-7")).getByText("Máximo disponible")).toBeInTheDocument();
  });
});

describe("CartView: quitar productos con animación (EH-53)", () => {
  it("al eliminar, la fila se marca como saliente y el producto se quita recién al terminar la animación", async () => {
    seed([lana, aguja]);
    const { user } = renderCart();
    const filaLana = fila("Lana fina 2-7").closest("li") as HTMLElement;

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));

    // Sigue en el carrito mientras se anima, pero ya no se puede tocar.
    expect(filaLana).toHaveAttribute("data-leaving", "true");
    expect(filaLana).toHaveAttribute("inert");
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("3");

    terminarAnimacion(filaLana);

    expect(screen.queryByRole("heading", { name: "Lana fina 2-7" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
    expect(total()).toHaveTextContent("901,00");
    expect(showToast).toHaveBeenCalledTimes(1);
  });

  it("la animación de un hijo no quita el producto", async () => {
    seed([lana]);
    const { user } = renderCart();

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));
    terminarAnimacion(screen.getByRole("heading", { name: "Lana fina 2-7" }));

    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  it("si el navegador nunca avisa el fin de la animación, el producto se quita igual y una sola vez", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    seed([lana, aguja]);
    const { user } = renderCart();
    const filaLana = fila("Lana fina 2-7").closest("li") as HTMLElement;

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });
    // Un `animationend` tardío no lo quita dos veces.
    terminarAnimacion(filaLana);

    expect(screen.queryByRole("heading", { name: "Lana fina 2-7" })).not.toBeInTheDocument();
    expect(showToast).toHaveBeenCalledTimes(1);
  });

  it("al quitar, el foco pasa al título (el botón que lo tenía desaparece)", async () => {
    seed([lana, aguja]);
    const { user } = renderCart();

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));
    terminarAnimacion(fila("Lana fina 2-7").closest("li") as HTMLElement);

    expect(screen.getByRole("heading", { name: "Carrito" })).toHaveFocus();
  });

  it("al quitar el último producto queda el estado vacío", async () => {
    seed([lana]);
    const { user } = renderCart();

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));
    terminarAnimacion(fila("Lana fina 2-7").closest("li") as HTMLElement);

    expect(screen.getByRole("heading", { name: "Tu carrito está vacío" })).toHaveFocus();
  });

  it("con movimiento reducido el producto se quita al instante, sin fase de salida", async () => {
    mockReducedMotion(true);
    seed([lana, aguja]);
    const { user } = renderCart();

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));

    expect(screen.queryByRole("heading", { name: "Lana fina 2-7" })).not.toBeInTheDocument();
    expect(document.querySelector("[data-leaving]")).toBeNull();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
  });
});
