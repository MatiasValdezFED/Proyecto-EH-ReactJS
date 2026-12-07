import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CartDrawer from "@/components/cart/CartDrawer";
import CartProvider from "@/components/cart/CartProvider";
import CartWidget from "@/components/layout/CartWidget";
import { LOW_STOCK_THRESHOLD } from "@/lib/config";
import type { ProductView } from "@/lib/products";
import { showToast } from "@/lib/toast";
import ProductCard from "./ProductCard";
import { FALLBACK_IMAGE } from "./ProductImage";

vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const product: ProductView = {
  id: "abc123",
  title: "Lana fina 2-7",
  description: "Lana x 100 g",
  priceCents: 120000,
  stock: 25,
  imageUrl: "/images/logo.jpg",
  category: "lanas",
};

function renderCard(overrides: Partial<ProductView> = {}) {
  return render(
    <CartProvider>
      <CartWidget />
      <ProductCard product={{ ...product, ...overrides }} />
      <CartDrawer />
    </CartProvider>,
  );
}

describe("ProductCard", () => {
  beforeEach(() => {
    vi.mocked(showToast).mockClear();
    window.localStorage.clear();
  });

  it("muestra título, precio formateado e imagen con alt", () => {
    renderCard();
    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
    expect(screen.getByText(/1\.200,00/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  // Regresión de EH-50: bajo el h2 de una sección de la home, un h5 salteaba h3 y h4 (Lighthouse).
  it("el título es un h3, para seguir al h2 de la sección sin saltear niveles", () => {
    renderCard();

    expect(screen.getByRole("heading", { level: 3, name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  it("muestra la imagen de respaldo cuando la foto no carga", () => {
    renderCard();
    const img = screen.getByRole("img", { name: "Lana fina 2-7" });
    fireEvent.error(img);
    expect(screen.getByRole("img", { name: "Lana fina 2-7" })).toHaveAttribute(
      "src",
      FALLBACK_IMAGE,
    );
  });

  it("el título enlaza al detalle del producto", () => {
    renderCard();
    expect(screen.getByRole("link", { name: "Lana fina 2-7" })).toHaveAttribute(
      "href",
      "/item/abc123",
    );
  });

  describe("insignias de stock", () => {
    it("con stock suficiente no muestra insignia", () => {
      renderCard({ stock: LOW_STOCK_THRESHOLD + 1 });
      expect(screen.queryByText("Últimas unidades")).toBeNull();
      expect(screen.queryByText("Sin stock")).toBeNull();
    });

    it("con pocas unidades (hasta el umbral) muestra 'Últimas unidades'", () => {
      renderCard({ stock: LOW_STOCK_THRESHOLD });
      expect(screen.getByText("Últimas unidades")).toBeInTheDocument();
    });

    it("sin stock muestra 'Sin stock'", () => {
      renderCard({ stock: 0 });
      expect(screen.getByText("Sin stock", { selector: "span" })).toBeInTheDocument();
      expect(screen.queryByText("Últimas unidades")).toBeNull();
    });
  });

  describe("botón Agregar", () => {
    it("tiene un aria-label con el nombre del producto", () => {
      renderCard();
      expect(
        screen.getByRole("button", { name: "Agregar Lana fina 2-7 al carrito" }),
      ).toBeEnabled();
    });

    it("agrega 1 unidad al carrito y abre el mini-carrito", async () => {
      const user = userEvent.setup();
      renderCard();

      await user.click(screen.getByRole("button", { name: "Agregar Lana fina 2-7 al carrito" }));

      const dialog = screen.getByRole("dialog", { name: "Tu carrito" });
      expect(within(dialog).getByText("Lana fina 2-7")).toBeInTheDocument();
      expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("1");
    });

    it("sin stock queda deshabilitado y no agrega nada", async () => {
      const user = userEvent.setup();
      renderCard({ stock: 0 });

      const button = screen.getByRole("button", { name: "Lana fina 2-7: sin stock" });
      expect(button).toBeDisabled();
      await user.click(button);

      expect(screen.queryByRole("dialog")).toBeNull();
    });

    it("con una sola unidad en stock no deja pasar el máximo: avisa en vez de sumar de más", async () => {
      const user = userEvent.setup();
      renderCard({ stock: 1 });
      const add = screen.getByRole("button", { name: "Agregar Lana fina 2-7 al carrito" });

      await user.click(add);
      await user.click(add);

      expect(showToast).toHaveBeenCalledWith(
        "Solo hay 1 unidades disponibles; tu carrito ya tiene el máximo",
        expect.any(String),
      );
    });
  });
});
