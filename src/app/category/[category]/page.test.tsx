import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProducts } from "@/lib/products";
import CategoryPage from "./page";

// `notFound()` de Next interrumpe el render lanzando un error; se simula igual.
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/lib/products", () => ({ getProducts: vi.fn() }));

const params = (category: string) => ({ params: Promise.resolve({ category }) });

describe("CategoryPage", () => {
  beforeEach(() => {
    vi.mocked(getProducts).mockReset();
  });

  // Regresión de EH-32: una categoría sin productos quedaba cargando para siempre.
  it("con una categoría sin productos muestra el estado vacío y no el spinner", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    render(await CategoryPage(params("tinturas")));

    expect(getProducts).toHaveBeenCalledWith({ category: "tinturas" });
    expect(screen.getByRole("heading", { name: "Tinturas" })).toBeInTheDocument();
    expect(screen.getByText("Todavía no hay productos en esta categoría.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver el catálogo completo" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("con productos muestra las tarjetas y no el estado vacío", async () => {
    vi.mocked(getProducts).mockResolvedValue([
      {
        id: "lana",
        title: "Lana fina 2-7",
        description: "Lana x 100 g",
        priceCents: 120000,
        stock: 3,
        imageUrl: "/images/products/lanas.svg",
        category: "lanas",
      },
    ]);

    render(await CategoryPage(params("lanas")));

    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
    expect(screen.queryByText("Todavía no hay productos en esta categoría.")).toBeNull();
  });

  it("deja que el error de la base llegue a error.tsx en vez de quedarse cargando", async () => {
    vi.mocked(getProducts).mockRejectedValue(new Error("db caída"));

    await expect(CategoryPage(params("lanas"))).rejects.toThrow("db caída");
  });
});
