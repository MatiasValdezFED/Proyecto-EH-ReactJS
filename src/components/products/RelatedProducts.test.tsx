import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import type { ProductView } from "@/lib/products";
import RelatedProducts from "./RelatedProducts";

const make = (id: string): ProductView => ({
  id,
  title: `Producto ${id}`,
  description: "",
  priceCents: 1000,
  stock: 10,
  imageUrl: "/images/products/fallback.svg",
  category: "hilos",
});

describe("RelatedProducts (EH-52)", () => {
  it("muestra el título de la sección y una tarjeta por producto", () => {
    render(<RelatedProducts products={[make("a"), make("b")]} />, { wrapper: CartProvider });

    expect(screen.getByRole("region", { name: "También te puede interesar" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("sin productos no renderiza nada", () => {
    const { container } = render(<RelatedProducts products={[]} />, { wrapper: CartProvider });

    expect(container).toBeEmptyDOMElement();
  });
});
