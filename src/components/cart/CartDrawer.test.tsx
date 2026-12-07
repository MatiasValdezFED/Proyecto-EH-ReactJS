import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatPrice } from "@/lib/format";
import CartDrawer from "./CartDrawer";
import CartProvider, { useCart } from "./CartProvider";
import { CART_STORAGE_KEY } from "./cartStorage";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));
const navigation = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));

const LANA = {
  productId: "lana",
  title: "Lana fina",
  priceCents: 120000,
  imageUrl: "/images/products/lana.svg",
  stock: 3,
};
const HILO = {
  productId: "hilo",
  title: "Hilo blanco",
  priceCents: 50000,
  imageUrl: "/images/products/hilo.svg",
  stock: 10,
};

function Controls() {
  const { openDrawer, addItem, totalUnits } = useCart();
  return (
    <>
      <button type="button" onClick={openDrawer}>
        Abrir carrito
      </button>
      <button type="button" onClick={() => addItem(LANA, 1)}>
        Sumar lana
      </button>
      <output aria-label="unidades">{totalUnits}</output>
    </>
  );
}

function renderDrawer(stored: Array<typeof LANA & { quantity: number }> = []) {
  if (stored.length > 0) {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: stored }));
  }
  return render(
    <CartProvider>
      <Controls />
      <CartDrawer />
    </CartProvider>,
  );
}

// `toHaveTextContent` normaliza los espacios del texto; el precio formateado trae uno no separable.
const price = (cents: number) => formatPrice(cents).replace(/\s+/g, " ");
const dialog = () => screen.getByRole("dialog", { name: "Tu carrito" });

describe("CartDrawer", () => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  afterEach(() => {
    window.localStorage.clear();
    document.body.style.overflow = "";
  });

  it("cerrado no se ve ni se puede enfocar, y todavía no dibuja la lista", () => {
    renderDrawer([{ ...LANA, quantity: 1 }]);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("dialog", { hidden: true }).parentElement).toHaveAttribute("inert");
    expect(screen.queryByText("Lana fina")).not.toBeInTheDocument();
    // Sin enlaces ni títulos hasta la primera apertura: si no, Next los prefetchearía en cada página
    // y el navegador bajaría la fuente de los encabezados (regresión medida en EH-48).
    expect(screen.queryAllByRole("link", { hidden: true })).toHaveLength(0);
    expect(screen.queryAllByRole("heading", { level: 3, hidden: true })).toHaveLength(0);
  });

  it("es un diálogo modal accesible y el foco vuelve al botón que lo abrió", async () => {
    const user = userEvent.setup();
    renderDrawer([{ ...LANA, quantity: 1 }]);

    const opener = screen.getByRole("button", { name: "Abrir carrito" });
    await user.click(opener);

    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(dialog()).toContainElement(document.activeElement as HTMLElement);
    expect(document.body.style.overflow).toBe("hidden");

    await user.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
  });

  it("se cierra con Esc y al tocar el fondo", async () => {
    const user = userEvent.setup();
    const { baseElement } = renderDrawer([{ ...LANA, quantity: 1 }]);

    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));
    expect(dialog()).toBeInTheDocument();
    const backdrop = baseElement.querySelector<HTMLElement>(
      '[aria-hidden="true"][class*="backdrop"]',
    );
    expect(backdrop).not.toBeNull();
    await user.click(backdrop!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra cada producto con miniatura, precio, subtotal y el total", async () => {
    const user = userEvent.setup();
    renderDrawer([
      { ...LANA, quantity: 2 },
      { ...HILO, quantity: 1 },
    ]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));

    const items = within(dialog()).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(within(items[0]).getByAltText("Lana fina")).toBeInTheDocument();
    expect(items[0]).toHaveTextContent(price(120000 * 2));
    expect(items[1]).toHaveTextContent(price(50000));
    expect(dialog()).toHaveTextContent(`Total${price(120000 * 2 + 50000)}`);
  });

  it("los botones − y + cambian la cantidad y respetan el tope de stock", async () => {
    const user = userEvent.setup();
    renderDrawer([{ ...LANA, quantity: 2 }]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));

    const more = within(dialog()).getByRole("button", { name: "Sumar una unidad de Lana fina" });
    await user.click(more);
    expect(screen.getByLabelText("unidades")).toHaveTextContent("3");
    expect(more).toBeDisabled();
    expect(within(dialog()).getByText("Máximo disponible")).toBeInTheDocument();

    await user.click(
      within(dialog()).getByRole("button", { name: "Restar una unidad de Lana fina" }),
    );
    expect(screen.getByLabelText("unidades")).toHaveTextContent("2");
    expect(more).toBeEnabled();
    expect(within(dialog()).queryByText("Máximo disponible")).not.toBeInTheDocument();
  });

  it("elimina un producto y, sin productos, muestra el estado vacío con un enlace al catálogo", async () => {
    const user = userEvent.setup();
    renderDrawer([{ ...LANA, quantity: 1 }]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));

    await user.click(within(dialog()).getByRole("button", { name: "Eliminar Lana fina" }));

    expect(within(dialog()).getByText("Tu carrito está vacío.")).toBeInTheDocument();
    expect(within(dialog()).getByRole("link", { name: "Ver productos" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(within(dialog()).queryByRole("link", { name: "Finalizar compra" })).toBeNull();
  });

  it("ofrece Finalizar compra y Ver carrito, y se cierra al elegirlos", async () => {
    const user = userEvent.setup();
    renderDrawer([{ ...LANA, quantity: 1 }]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));

    const checkout = within(dialog()).getByRole("link", { name: "Finalizar compra" });
    expect(checkout).toHaveAttribute("href", "/checkout");
    expect(within(dialog()).getByRole("link", { name: "Ver carrito" })).toHaveAttribute(
      "href",
      "/cart",
    );

    await user.click(checkout);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("se cierra cuando cambia la ruta", async () => {
    const user = userEvent.setup();
    const { rerender } = renderDrawer([{ ...LANA, quantity: 1 }]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));
    expect(dialog()).toBeInTheDocument();

    navigation.pathname = "/cart";
    await act(async () => {
      rerender(
        <CartProvider>
          <Controls />
          <CartDrawer />
        </CartProvider>,
      );
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("no rompe la persistencia: los cambios hechos en el panel se guardan en localStorage", async () => {
    const user = userEvent.setup();
    renderDrawer([{ ...HILO, quantity: 1 } as never]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));

    await user.click(
      within(dialog()).getByRole("button", { name: "Sumar una unidad de Hilo blanco" }),
    );

    const saved = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "{}");
    expect(saved.items[0]).toMatchObject({ productId: "hilo", quantity: 2 });
  });

  it("se actualiza cuando otra pestaña cambia el carrito (sincronización)", async () => {
    const user = userEvent.setup();
    renderDrawer([{ ...LANA, quantity: 1 }]);
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));

    await act(async () => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CART_STORAGE_KEY,
          storageArea: window.localStorage,
          newValue: JSON.stringify({ items: [{ ...HILO, quantity: 4 }] }),
        }),
      );
    });

    expect(within(dialog()).getByText("Hilo blanco")).toBeInTheDocument();
    expect(within(dialog()).queryByText("Lana fina")).not.toBeInTheDocument();
  });
});
