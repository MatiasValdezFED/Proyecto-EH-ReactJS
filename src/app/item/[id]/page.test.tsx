import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProductById } from "@/lib/products";
import ItemNotFound from "./not-found";
import ItemPage from "./page";

// `notFound()` de Next interrumpe el render lanzando un error; se simula igual.
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/lib/products", () => ({ getProductById: vi.fn() }));
// El detalle solo necesita el producto: el cliente del carrito no forma parte de esta prueba.
vi.mock("@/components/products/AddToCart", () => ({ default: () => null }));

import { notFound } from "next/navigation";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("ItemPage", () => {
  beforeEach(() => {
    vi.mocked(notFound).mockClear();
    vi.mocked(getProductById).mockReset();
  });

  it("llama a notFound() cuando el producto no existe", async () => {
    vi.mocked(getProductById).mockResolvedValue(null);

    await expect(ItemPage(params("no-existe"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getProductById).toHaveBeenCalledWith("no-existe");
    expect(notFound).toHaveBeenCalledOnce();
  });

  it("no llama a notFound() cuando el producto existe", async () => {
    vi.mocked(getProductById).mockResolvedValue({
      id: "lana",
      title: "Lana fina 2-7",
      description: "Lana x 100 g",
      priceCents: 120000,
      stock: 3,
      imageUrl: "/images/logo.jpg",
      category: "lanas",
    });

    render(await ItemPage(params("lana")));
    expect(notFound).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });
});

describe("ItemNotFound", () => {
  it("muestra el mensaje y un link al catálogo", () => {
    render(<ItemNotFound />);
    expect(
      screen.getByText("Este producto no existe o ya no está disponible."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver el catálogo completo" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
