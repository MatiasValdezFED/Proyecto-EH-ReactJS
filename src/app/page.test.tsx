import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import { getFeaturedProducts, getProducts } from "@/lib/products";
import Home from "./page";

vi.mock("next/navigation", () => ({
  // El toolbar de búsqueda (componente de cliente) usa el router y la ruta actual.
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/lib/products", () => ({ getProducts: vi.fn(), getFeaturedProducts: vi.fn() }));

const search = (searchParams: Record<string, string | string[]> = {}) => ({
  searchParams: Promise.resolve(searchParams),
});

const hilo = {
  id: "hilo",
  title: "Hilo rojo",
  description: "Hilo de algodón",
  priceCents: 50000,
  stock: 10,
  imageUrl: "/images/products/hilos.svg",
  category: "hilos" as const,
};

describe("Home", () => {
  beforeEach(() => {
    vi.mocked(getProducts).mockReset();
    vi.mocked(getFeaturedProducts).mockReset().mockResolvedValue([]);
  });

  it("sin parámetros lista todo ordenado por nombre", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search()), { wrapper: CartProvider });

    expect(getProducts).toHaveBeenCalledWith({ query: undefined, sort: "name" });
    expect(screen.getByRole("heading", { name: "Hilo rojo" })).toBeInTheDocument();
    expect(screen.queryByText(/resultado/)).toBeNull();
  });

  describe("presentación (EH-50)", () => {
    it("muestra el héroe, las categorías, los destacados, cómo comprar y el catálogo, en ese orden", async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo]);
      vi.mocked(getFeaturedProducts).mockResolvedValue([
        { ...hilo, id: "nuevo", title: "Hilo nuevo" },
      ]);

      render(await Home(search()), { wrapper: CartProvider });

      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Todo para tus labores");
      expect(
        screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent),
      ).toEqual([
        "Comprá por categoría",
        "Productos destacados",
        "Cómo comprar",
        "Todos los productos",
      ]);
      expect(screen.getByRole("heading", { name: "Hilo nuevo" })).toBeInTheDocument();
      expect(getFeaturedProducts).toHaveBeenCalledOnce();
    });

    it("el botón del héroe lleva al catálogo completo de la misma página", async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo]);

      const { container } = render(await Home(search()), { wrapper: CartProvider });

      expect(screen.getByRole("link", { name: "Ver catálogo" })).toHaveAttribute(
        "href",
        "#catalogo",
      );
      expect(container.querySelector("#catalogo")).toContainElement(screen.getByRole("search"));
    });

    it("sin productos con stock no muestra la sección de destacados", async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo]);

      render(await Home(search()), { wrapper: CartProvider });

      expect(screen.queryByRole("heading", { name: "Productos destacados" })).toBeNull();
    });

    it("con una búsqueda va directo a los resultados, sin héroe ni destacados", async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo]);

      render(await Home(search({ q: "hilo" })), { wrapper: CartProvider });

      expect(getFeaturedProducts).not.toHaveBeenCalled();
      expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
      expect(screen.queryByRole("heading", { name: "Comprá por categoría" })).toBeNull();
      expect(screen.getByRole("heading", { name: "Todos los productos" })).toBeInTheDocument();
      expect(screen.getByText("1 resultado para «hilo»")).toBeInTheDocument();
    });

    it("solo cambiar el orden mantiene la presentación", async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo]);

      render(await Home(search({ sort: "price-asc" })), { wrapper: CartProvider });

      expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    });
  });

  describe("catálogo (EH-51)", () => {
    it('muestra el contador de productos y los chips de categoría con "Todas" activa', async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo, { ...hilo, id: "otro" }]);

      render(await Home(search()), { wrapper: CartProvider });

      expect(screen.getByText("2 productos")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("aria-current", "page");
    });

    it("los chips conservan la búsqueda y el orden al cambiar de categoría", async () => {
      vi.mocked(getProducts).mockResolvedValue([hilo]);

      render(await Home(search({ q: "rojo", sort: "price-asc" })), { wrapper: CartProvider });

      expect(screen.getByRole("link", { name: "Lanas" })).toHaveAttribute(
        "href",
        "/category/lanas?q=rojo&sort=price-asc",
      );
    });
  });

  it("?q=hilo filtra y muestra la cantidad de resultados", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search({ q: "hilo" })), { wrapper: CartProvider });

    expect(getProducts).toHaveBeenCalledWith({ query: "hilo", sort: "name" });
    expect(screen.getByText("1 resultado para «hilo»")).toBeInTheDocument();
  });

  it("?sort=price-desc ordena de mayor a menor precio", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search({ sort: "price-desc" })), { wrapper: CartProvider });

    expect(getProducts).toHaveBeenCalledWith({ query: undefined, sort: "price-desc" });
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveValue("price-desc");
  });

  it("?sort=invalido no rompe la página", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search({ sort: "invalido" })), { wrapper: CartProvider });

    expect(getProducts).toHaveBeenCalledWith({ query: undefined, sort: "name" });
    expect(screen.getByRole("heading", { name: "Hilo rojo" })).toBeInTheDocument();
  });

  it("el formulario es un GET con los campos q y sort (funciona sin JavaScript)", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search()), { wrapper: CartProvider });

    const form = screen.getByRole("search");
    expect(form).toHaveAttribute("method", "get");
    expect(screen.getByRole("searchbox", { name: "Buscar productos" })).toHaveAttribute(
      "name",
      "q",
    );
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveAttribute("name", "sort");
    expect(screen.getByRole("button", { name: "Buscar" })).toHaveAttribute("type", "submit");
  });

  it("sin resultados muestra el aviso con el término y un link para limpiar", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    render(await Home(search({ q: "zzz" })), { wrapper: CartProvider });

    expect(screen.getByText("No encontramos productos para «zzz»")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Limpiar la búsqueda" })).toHaveAttribute("href", "/");
  });

  it("sin productos y sin búsqueda muestra el estado vacío del catálogo", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    render(await Home(search()), { wrapper: CartProvider });

    expect(screen.getByText("Todavía no hay productos.")).toBeInTheDocument();
  });
});
