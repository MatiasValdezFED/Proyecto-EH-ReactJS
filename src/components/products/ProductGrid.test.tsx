import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import type { ProductView } from "@/lib/products";
import ProductGrid from "./ProductGrid";

const make = (id: string): ProductView => ({
  id,
  title: `Producto ${id}`,
  description: "",
  priceCents: 1000,
  stock: 10,
  imageUrl: "/images/products/fallback.svg",
  category: "hilos",
});

describe("ProductGrid (EH-51)", () => {
  it("renderiza una lista con un ítem por producto", () => {
    render(<ProductGrid products={[make("a"), make("b")]} />, { wrapper: CartProvider });

    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  // Los productos entran escalonados una sola vez: al cambiar el orden la grilla no se vuelve a montar.
  it("al cambiar el orden reutiliza la lista y las tarjetas (no se animan de nuevo)", () => {
    const { rerender } = render(<ProductGrid products={[make("a"), make("b")]} />, {
      wrapper: CartProvider,
    });
    const list = screen.getByRole("list");
    const first = screen.getByRole("heading", { name: "Producto a" });

    rerender(<ProductGrid products={[make("b"), make("a")]} />);

    expect(screen.getByRole("list")).toBe(list);
    expect(screen.getByRole("heading", { name: "Producto a" })).toBe(first);
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Producto b",
      "Producto a",
    ]);
  });
});
