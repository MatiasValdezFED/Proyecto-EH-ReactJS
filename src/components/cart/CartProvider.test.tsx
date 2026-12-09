import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockReducedMotion } from "@/components/motion/testing";
import CartWidget from "@/components/layout/CartWidget";
import CartProvider, { useCart } from "./CartProvider";
import { CART_STORAGE_KEY } from "./cartStorage";
import CartView from "./CartView";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));

afterEach(() => vi.unstubAllGlobals());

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
    // Con movimiento reducido el producto se quita al instante (la salida animada se prueba en CartView).
    mockReducedMotion(true);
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

    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("0");

    await user.click(screen.getByRole("button", { name: "agregar" }));
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
    expect(screen.getByText("Total").parentElement).toHaveTextContent("2.400,00");
    expect(screen.getByRole("link", { name: "Finalizar compra" })).toHaveAttribute(
      "href",
      "/checkout",
    );

    await user.click(screen.getByRole("button", { name: "Eliminar Lana fina 2-7" }));
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("0");
    expect(screen.getByRole("link", { name: "Ver productos" })).toHaveAttribute("href", "/");
  });
});

// EH-28: el carrito sobrevive a la recarga.
describe("persistencia del carrito en localStorage (EH-28)", () => {
  const stored = { ...lana, quantity: 2 };
  const read = () => window.localStorage.getItem(CART_STORAGE_KEY);

  it("guarda el carrito al agregar y lo recupera al montar de nuevo (recarga)", () => {
    const first = renderHook(() => useCart(), { wrapper: CartProvider });
    act(() => {
      first.result.current.addItem(lana, 2);
    });
    expect(JSON.parse(read()!)).toEqual({ items: [stored] });
    first.unmount();

    const reloaded = renderHook(() => useCart(), { wrapper: CartProvider });
    expect(reloaded.result.current.hydrated).toBe(true);
    expect(reloaded.result.current.items).toEqual([stored]);
    expect(reloaded.result.current.totalUnits).toBe(2);
  });

  it("no pisa lo guardado con el carrito vacío inicial", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: [stored] }));
    renderHook(() => useCart(), { wrapper: CartProvider });
    expect(JSON.parse(read()!)).toEqual({ items: [stored] });
  });

  it.each([
    ["JSON roto", "{esto no es json"],
    ["un esquema inválido", JSON.stringify({ items: [{ ...stored, quantity: -3 }] })],
    ["un tipo incorrecto", JSON.stringify("hola")],
  ])("un valor corrupto (%s) no rompe la app y queda un carrito vacío", (_caso, raw) => {
    window.localStorage.setItem(CART_STORAGE_KEY, raw);
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });

    expect(result.current.hydrated).toBe(true);
    expect(result.current.items).toEqual([]);
    expect(read()).toBeNull();
  });

  it("después de vaciar el carrito (compra exitosa) una recarga lo encuentra vacío", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: [stored] }));
    const first = renderHook(() => useCart(), { wrapper: CartProvider });
    act(() => {
      first.result.current.resetCart();
    });
    expect(read()).toBeNull();
    first.unmount();

    const reloaded = renderHook(() => useCart(), { wrapper: CartProvider });
    expect(reloaded.result.current.items).toEqual([]);
  });

  it("sincroniza con otra pestaña a través del evento storage", () => {
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CART_STORAGE_KEY,
          newValue: JSON.stringify({ items: [stored] }),
          storageArea: window.localStorage,
        }),
      );
    });
    expect(result.current.items).toEqual([stored]);

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CART_STORAGE_KEY,
          newValue: null,
          storageArea: window.localStorage,
        }),
      );
    });
    expect(result.current.items).toEqual([]);
  });

  it("ignora eventos storage de otras claves", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: [stored] }));
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "otra-clave",
          newValue: null,
          storageArea: window.localStorage,
        }),
      );
    });
    expect(result.current.items).toEqual([stored]);
  });

  it("antes de hidratar el CartWidget no muestra el número (render de servidor)", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: [stored] }));
    const html = renderToString(
      <CartProvider>
        <CartWidget />
      </CartProvider>,
    );
    expect(html).not.toContain("Unidades en el carrito");
  });

  it("después de hidratar el CartWidget muestra las unidades guardadas", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: [stored] }));
    render(
      <CartProvider>
        <CartWidget />
      </CartProvider>,
    );
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
  });
});
