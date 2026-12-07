import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ProductView } from "@/lib/products";
import ProductCard from "./ProductCard";
import { FALLBACK_IMAGE } from "./ProductImage";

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

  // Regresión de EH-50: bajo el h2 de una sección de la home, un h5 salteaba h3 y h4 (Lighthouse).
  it("el título es un h3, para seguir al h2 de la sección sin saltear niveles", () => {
    render(<ProductCard product={product} />);

    expect(screen.getByRole("heading", { level: 3, name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  it("muestra la imagen de respaldo cuando la foto no carga", () => {
    render(<ProductCard product={product} />);
    const img = screen.getByRole("img", { name: "Lana fina 2-7" });
    fireEvent.error(img);
    expect(screen.getByRole("img", { name: "Lana fina 2-7" })).toHaveAttribute(
      "src",
      FALLBACK_IMAGE,
    );
  });

  it("enlaza al detalle del producto", () => {
    render(<ProductCard product={product} />);
    expect(screen.getByRole("link", { name: "Ver detalle" })).toHaveAttribute(
      "href",
      "/item/abc123",
    );
  });
});
