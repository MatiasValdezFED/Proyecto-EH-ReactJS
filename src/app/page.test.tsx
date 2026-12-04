import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProducts } from "@/lib/products";
import Home from "./page";

vi.mock("next/navigation", () => ({
  // El toolbar de búsqueda (componente de cliente) usa el router y la ruta actual.
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/lib/products", () => ({ getProducts: vi.fn() }));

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
  });

  it("sin parámetros lista todo ordenado por nombre", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search()));

    expect(getProducts).toHaveBeenCalledWith({ query: undefined, sort: "name" });
    expect(screen.getByRole("heading", { name: "Hilo rojo" })).toBeInTheDocument();
    expect(screen.queryByText(/resultado/)).toBeNull();
  });

  it("?q=hilo filtra y muestra la cantidad de resultados", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search({ q: "hilo" })));

    expect(getProducts).toHaveBeenCalledWith({ query: "hilo", sort: "name" });
    expect(screen.getByText("1 resultado para «hilo»")).toBeInTheDocument();
  });

  it("?sort=price-desc ordena de mayor a menor precio", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search({ sort: "price-desc" })));

    expect(getProducts).toHaveBeenCalledWith({ query: undefined, sort: "price-desc" });
    expect(screen.getByRole("combobox", { name: "Ordenar por" })).toHaveValue("price-desc");
  });

  it("?sort=invalido no rompe la página", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search({ sort: "invalido" })));

    expect(getProducts).toHaveBeenCalledWith({ query: undefined, sort: "name" });
    expect(screen.getByRole("heading", { name: "Hilo rojo" })).toBeInTheDocument();
  });

  it("el formulario es un GET con los campos q y sort (funciona sin JavaScript)", async () => {
    vi.mocked(getProducts).mockResolvedValue([hilo]);

    render(await Home(search()));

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

    render(await Home(search({ q: "zzz" })));

    expect(screen.getByText("No encontramos productos para «zzz»")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Limpiar la búsqueda" })).toHaveAttribute("href", "/");
  });

  it("sin productos y sin búsqueda muestra el estado vacío del catálogo", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    render(await Home(search()));

    expect(screen.getByText("Todavía no hay productos.")).toBeInTheDocument();
  });
});
