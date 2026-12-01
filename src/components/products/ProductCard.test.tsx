import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ProductView } from "@/lib/products";
import ProductCard from "./ProductCard";

const product: ProductView = {
  id: "abc123",
  title: "Lana fina 2-7",
  description: "Lana x 100 g",
  priceCents: 120000,
  stock: 25,
  imageUrl: "/images/logo.jpg",
  category: "lanas",
};

describe("ProductCard", () => {
  it("muestra título, precio formateado e imagen con alt", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
    expect(screen.getByText(/1\.200,00/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  it("enlaza al detalle del producto", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("link", { name: "Ver detalle" })).toHaveAttribute(
      "href",
      "/item/abc123",
    );
  });
});
