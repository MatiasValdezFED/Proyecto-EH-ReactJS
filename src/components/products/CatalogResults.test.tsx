import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import type { ProductView } from "@/lib/products";
import CatalogResults from "./CatalogResults";

const make = (id: string): ProductView => ({
  id,
  title: `Producto ${id}`,
  description: "",
  priceCents: 1000,
  stock: 10,
  imageUrl: "/images/products/fallback.svg",
  category: "hilos",
});

const props = { clearHref: "/", emptyMessage: "Todavía no hay productos." };

describe("CatalogResults (EH-51)", () => {
  it("sin búsqueda muestra el contador de productos", () => {
    render(<CatalogResults {...props} products={[make("a"), make("b"), make("c")]} />, {
      wrapper: CartProvider,
    });

    expect(screen.getByText("3 productos")).toBeInTheDocument();
  });

  it("con un solo producto el contador va en singular", () => {
    render(<CatalogResults {...props} products={[make("a")]} />, { wrapper: CartProvider });

    expect(screen.getByText("1 producto")).toBeInTheDocument();
  });

  it("con búsqueda el contador nombra el término", () => {
    render(<CatalogResults {...props} query="hilo" products={[make("a"), make("b")]} />, {
      wrapper: CartProvider,
    });

    expect(screen.getByText("2 resultados para «hilo»")).toBeInTheDocument();
  });

  it("el contador es una región en vivo educada para los lectores de pantalla", () => {
    render(<CatalogResults {...props} products={[make("a")]} />, { wrapper: CartProvider });

    expect(screen.getByText("1 producto")).toHaveAttribute("aria-live", "polite");
  });

  it("lista los productos como una lista de tarjetas", () => {
    render(<CatalogResults {...props} products={[make("a"), make("b")]} />, {
      wrapper: CartProvider,
    });

    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("sin productos no muestra el contador y sí el estado vacío", () => {
    render(<CatalogResults {...props} products={[]} />, { wrapper: CartProvider });

    expect(screen.queryByText(/producto/i, { selector: "p[aria-live]" })).toBeNull();
    expect(screen.getByText("Todavía no hay productos.")).toBeInTheDocument();
  });

  it("sin resultados para una búsqueda sugiere qué hacer y ofrece limpiarla", () => {
    render(<CatalogResults {...props} query="zzz" clearHref="/?sort=price-asc" products={[]} />, {
      wrapper: CartProvider,
    });

    expect(screen.getByText("No encontramos productos para «zzz»")).toBeInTheDocument();
    expect(screen.getByText(/otra palabra/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Limpiar la búsqueda" })).toHaveAttribute(
      "href",
      "/?sort=price-asc",
    );
  });
});
