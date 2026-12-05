import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProducts } from "@/lib/products";
import CategoryPage, { generateMetadata } from "./page";

// `notFound()` de Next interrumpe el render lanzando un error; se simula igual.
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  // El toolbar de búsqueda (componente de cliente) usa el router y la ruta actual.
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/category/lanas",
}));
vi.mock("@/lib/products", () => ({ getProducts: vi.fn() }));

const params = (category: string, searchParams: Record<string, string | string[]> = {}) => ({
  params: Promise.resolve({ category }),
  searchParams: Promise.resolve(searchParams),
});

const lana = {
  id: "lana",
  title: "Lana fina 2-7",
  description: "Lana x 100 g",
  priceCents: 120000,
  stock: 3,
  imageUrl: "/images/products/lanas.svg",
  category: "lanas" as const,
};

describe("CategoryPage", () => {
  beforeEach(() => {
    vi.mocked(getProducts).mockReset();
  });

  // Regresión de EH-32: una categoría sin productos quedaba cargando para siempre.
  it("con una categoría sin productos muestra el estado vacío y no el spinner", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    render(await CategoryPage(params("tinturas")));

    expect(getProducts).toHaveBeenCalledWith({
      category: "tinturas",
      query: undefined,
      sort: "name",
    });
    expect(screen.getByRole("heading", { name: "Tinturas" })).toBeInTheDocument();
    expect(screen.getByText("Todavía no hay productos en esta categoría.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver el catálogo completo" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("con productos muestra las tarjetas y no el estado vacío", async () => {
    vi.mocked(getProducts).mockResolvedValue([lana]);

    render(await CategoryPage(params("lanas")));

    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
    expect(screen.queryByText("Todavía no hay productos en esta categoría.")).toBeNull();
  });

  it("deja que el error de la base llegue a error.tsx en vez de quedarse cargando", async () => {
    vi.mocked(getProducts).mockRejectedValue(new Error("db caída"));

    await expect(CategoryPage(params("lanas"))).rejects.toThrow("db caída");
  });

  it("combina la búsqueda y el orden de la URL con el filtro de la categoría", async () => {
    vi.mocked(getProducts).mockResolvedValue([lana]);

    render(await CategoryPage(params("lanas", { q: " fina ", sort: "price-desc" })));

    expect(getProducts).toHaveBeenCalledWith({
      category: "lanas",
      query: "fina",
      sort: "price-desc",
    });
    expect(screen.getByText("1 resultado para «fina»")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Buscar productos" })).toHaveValue("fina");
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveValue("price-desc");
  });

  it("un orden inválido no rompe la página: usa el orden por defecto", async () => {
    vi.mocked(getProducts).mockResolvedValue([lana]);

    render(await CategoryPage(params("lanas", { sort: "invalido" })));

    expect(getProducts).toHaveBeenCalledWith({ category: "lanas", query: undefined, sort: "name" });
    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  it("sin resultados para la búsqueda avisa y ofrece limpiarla conservando el orden", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    render(await CategoryPage(params("lanas", { q: "zzz", sort: "price-asc" })));

    expect(screen.getByText("No encontramos productos para «zzz»")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Limpiar la búsqueda" })).toHaveAttribute(
      "href",
      "/category/lanas?sort=price-asc",
    );
  });

  describe("generateMetadata (EH-37)", () => {
    it("el título es el nombre de la categoría", async () => {
      const metadata = await generateMetadata({
        params: Promise.resolve({ category: "lenceria" }),
      });

      expect(metadata.title).toBe("Lencería");
      expect(metadata.description).toContain("Lencería");
      expect(metadata.openGraph?.title).toBe("Lencería");
      // Sin imagen propia, la vista previa usa la de la marca.
      expect(metadata.openGraph?.images).toEqual(["/opengraph-image.png"]);
    });

    it("con una categoría inexistente no define título (la página responde 404)", async () => {
      const metadata = await generateMetadata({ params: Promise.resolve({ category: "zapatos" }) });

      expect(metadata).toEqual({});
    });
  });
});
