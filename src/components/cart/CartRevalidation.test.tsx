import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOrder } from "@/app/checkout/actions";
import { getCartAvailability } from "@/app/cart/actions";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import type { CartAvailability } from "@/lib/cart-availability";
import CartDrawer from "./CartDrawer";
import CartProvider, { REVALIDATION_TIMEOUT_MS, useCart } from "./CartProvider";
import { CART_STORAGE_KEY, parseStoredCart } from "./cartStorage";
import CartView from "./CartView";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/checkout/actions", () => ({ createOrder: vi.fn() }));

const lana = {
  productId: "lana",
  title: "Lana fina",
  priceCents: 120000,
  imageUrl: "/images/products/lana.svg",
  stock: 5,
  quantity: 3,
};
const hilo = { ...lana, productId: "hilo", title: "Hilo", priceCents: 50000, quantity: 1 };

const current = (item: typeof lana, overrides = {}) => ({
  status: "available" as const,
  title: item.title,
  priceCents: item.priceCents,
  stock: item.stock,
  imageUrl: item.imageUrl,
  ...overrides,
});
const respond = (products: CartAvailability) =>
  vi.mocked(getCartAvailability).mockResolvedValue({ ok: true, products });
const seed = (items: (typeof lana)[]) =>
  window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items }));
const stored = () => parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
const renderIn = (view: React.ReactNode) => render(<CartProvider>{view}</CartProvider>);
/** El texto de cada aviso, con el nombre del producto incluido. */
const notices = () =>
  screen
    .getAllByRole("status")
    .flatMap((region) => within(region).queryAllByRole("listitem"))
    .map((item) => item.textContent?.replace(/\s+/g, " "));

beforeEach(() => {
  vi.mocked(getCartAvailability).mockReset();
  vi.mocked(createOrder).mockReset();
});

describe("revalidación del carrito (EH-79)", () => {
  it("al abrir el carrito quita, actualiza y avisa qué cambió", async () => {
    seed([lana, hilo]);
    respond({ lana: { status: "unavailable" }, hilo: current(hilo, { priceCents: 60000 }) });
    renderIn(<CartView />);

    expect(await screen.findByText(/porque ya no está disponible/)).toBeInTheDocument();
    expect(notices()).toEqual([
      "Quitamos Lana fina porque ya no está disponible.",
      "El precio de Hilo cambió a $ 600,00.",
    ]);
    expect(screen.queryByRole("heading", { name: "Lana fina" })).not.toBeInTheDocument();
    expect(screen.getByText("Total").parentElement).toHaveTextContent("600,00");
    expect(stored()).toEqual([{ ...hilo, priceCents: 60000 }]);
    expect(getCartAvailability).toHaveBeenCalledExactlyOnceWith([
      { productId: "lana" },
      { productId: "hilo" },
    ]);
  });

  it("si el carrito queda vacío, el aviso se muestra igual y se puede descartar", async () => {
    const user = userEvent.setup();
    seed([lana]);
    respond({ lana: current(lana, { stock: 0 }) });
    renderIn(<CartView />);

    expect(await screen.findByText(/porque se quedó sin stock/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tu carrito está vacío" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByText(/porque se quedó sin stock/)).not.toBeInTheDocument();
  });

  it("mientras consulta oculta el contenido viejo, y si no hay respuesta lo muestra", async () => {
    vi.useFakeTimers();
    seed([lana]);
    vi.mocked(getCartAvailability).mockReturnValue(new Promise(() => {}));
    renderIn(<CartView />);

    const list = screen.getByRole("list", { name: "Productos del carrito" });
    expect(list.closest("[data-checking]")).not.toBeNull();
    expect(screen.getByText("Revisando tu carrito…")).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(REVALIDATION_TIMEOUT_MS));

    expect(list.closest("[data-checking]")).toBeNull();
    expect(screen.queryByText("Revisando tu carrito…")).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it.each([
    ["no hay conexión", () => Promise.reject(new TypeError("Failed to fetch"))],
    ["el servidor no puede responder", () => Promise.resolve({ ok: false as const })],
  ])("si %s el carrito queda como estaba", async (_caso, response) => {
    seed([lana]);
    vi.mocked(getCartAvailability).mockImplementation(response);
    renderIn(<CartView />);
    await act(async () => {});

    expect(screen.getByRole("heading", { name: "Lana fina" })).toBeInTheDocument();
    expect(document.querySelector("[data-checking]")).toBeNull();
    expect(stored()).toEqual([lana]);
  });

  it("el mini-carrito revalida al abrirse, no antes, y una sola vez en la misma página", async () => {
    const user = userEvent.setup();
    function Open() {
      const { openDrawer } = useCart();
      return <button onClick={openDrawer}>Abrir carrito</button>;
    }
    seed([lana]);
    respond({ lana: current(lana, { stock: 1 }) });
    renderIn(
      <>
        <Open />
        <CartDrawer />
      </>,
    );
    expect(getCartAvailability).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));
    expect(await screen.findByText(/Queda solo 1 de/)).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Abrir carrito" }));
    expect(getCartAvailability).toHaveBeenCalledOnce();
  });

  it("el checkout muestra el precio actual y avisa", async () => {
    seed([hilo]);
    respond({ hilo: current(hilo, { priceCents: 70000 }) });
    renderIn(<CheckoutForm />);

    expect(await screen.findByText(/El precio de/)).toBeInTheDocument();
    expect(screen.getByText("Total").parentElement).toHaveTextContent("700,00");
  });

  it("si createOrder rechaza un producto, el error lo nombra y el carrito se corrige", async () => {
    const user = userEvent.setup();
    seed([lana, hilo]);
    respond({ lana: current(lana), hilo: current(hilo) });
    renderIn(<CheckoutForm />);
    await act(async () => {});

    await user.type(screen.getByLabelText("Teléfono *"), "1122334455");
    await user.type(screen.getByLabelText("Email *"), "ana@example.com");
    await user.type(screen.getByLabelText("Repetí tu email *"), "ana@example.com");
    // Se oculta justo después de abrir la pantalla.
    respond({ lana: { status: "unavailable" }, hilo: current(hilo) });
    vi.mocked(createOrder).mockResolvedValue({
      ok: false,
      message: "Uno de los productos de tu carrito ya no está disponible.",
      unavailableProductId: "lana",
    });
    await user.click(screen.getByRole("button", { name: "Enviar información" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      '"Lana fina" ya no está disponible.',
    );
    expect(await screen.findByText(/porque ya no está disponible/)).toBeInTheDocument();
    expect(stored()).toEqual([hilo]);
    expect(screen.getByLabelText("Teléfono *")).toHaveValue("1122334455");
  });
});
