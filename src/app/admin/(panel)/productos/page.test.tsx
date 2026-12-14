import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminProductRow } from "@/lib/admin-products";
import AdminProductsPage, { generateMetadata } from "./page";

const requireAdmin = vi.fn();
const getAdminProductsPage = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/admin-products", () => ({
  getAdminProductsPage: (...args: unknown[]) => getAdminProductsPage(...args),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  usePathname: () => "/admin/productos",
}));

const product = (id: string, patch: Partial<AdminProductRow> = {}): AdminProductRow => ({
  id,
  title: `Producto ${id}`,
  priceCents: 150000,
  stock: 20,
  imageUrl: "/images/products/lanas.svg",
  category: "lanas",
  published: true,
  createdAt: new Date("2026-12-14T15:00:00Z"),
  updatedAt: new Date("2026-12-14T15:00:00Z"),
  ...patch,
});

const result = (items: AdminProductRow[], total = items.length, page = 1, pageCount = 1) => ({
  items,
  total,
  page,
  pageCount,
});

const render_ = async (params: Record<string, string | string[] | undefined> = {}) =>
  render(await AdminProductsPage({ searchParams: Promise.resolve(params) }));

beforeEach(() => {
  requireAdmin.mockReset();
  getAdminProductsPage.mockReset();
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  getAdminProductsPage.mockResolvedValue(result([product("a")]));
});

describe("/admin/productos (EH-71)", () => {
  it("verifica la sesión de administradora por su cuenta, antes de consultar", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login"));

    await expect(AdminProductsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "NEXT_REDIRECT:/admin/login",
    );
    expect(getAdminProductsPage).not.toHaveBeenCalled();
  });

  it("el título de la pestaña también verifica la sesión (no delata el panel a un cliente)", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    await expect(generateMetadata()).rejects.toThrow("NEXT_NOT_FOUND");

    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
    expect(await generateMetadata()).toEqual({ title: "Mis productos" });
  });

  it("consulta con los filtros de la URL, validados", async () => {
    await render_({ q: " lana ", category: "lanas", status: "hidden", sort: "name", page: "2" });

    expect(getAdminProductsPage).toHaveBeenCalledWith({
      query: "lana",
      category: "lanas",
      status: "hidden",
      sort: "name",
      page: 2,
    });
  });

  it("una URL inventada no rompe: usa los valores por defecto", async () => {
    await render_({ category: "ropa", sort: "precio", page: "-3", status: ["a", "b"] });

    expect(getAdminProductsPage).toHaveBeenCalledWith({
      query: undefined,
      category: undefined,
      status: undefined,
      sort: "recent",
      page: 1,
    });
  });

  it("muestra el título, los filtros, la cantidad y los productos", async () => {
    getAdminProductsPage.mockResolvedValue(result([product("a"), product("b")]));
    await render_();

    expect(screen.getByRole("heading", { level: 1, name: "Mis productos" })).toBeVisible();
    expect(screen.getByRole("search")).toBeVisible();
    expect(screen.getByText("2 productos")).toBeVisible();
    const table = screen.getByRole("table");
    expect(within(table).getByText("Producto a")).toBeVisible();
    expect(within(table).getByText("Producto b")).toBeVisible();
  });

  it("dice '1 producto' en singular", async () => {
    await render_();
    expect(screen.getByText("1 producto")).toBeVisible();
  });

  it("agotados y stock bajo se distinguen a simple vista", async () => {
    getAdminProductsPage.mockResolvedValue(
      result([
        product("a", { stock: 0 }),
        product("b", { stock: 2 }),
        product("c", { stock: 50, published: false }),
      ]),
    );
    await render_();

    const table = screen.getByRole("table");
    expect(within(table).getAllByText("Agotado")).toHaveLength(1);
    expect(within(table).getAllByText("Stock bajo")).toHaveLength(1);
    expect(within(table).getAllByText("Oculto")).toHaveLength(1);
    expect(within(table).getAllByText("Publicado")).toHaveLength(2);
  });

  it("con varias páginas muestra el total, la página y la paginación", async () => {
    getAdminProductsPage.mockResolvedValue(result([product("a")], 45, 2, 3));
    await render_({ page: "2" });

    expect(screen.getByText("45 productos · Página 2 de 3")).toBeVisible();
    expect(screen.getByRole("navigation", { name: "Paginación" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Siguiente/ })).toHaveAttribute(
      "href",
      "/admin/productos?page=3",
    );
  });

  it("muestra la página que devolvió la consulta, aunque la URL pidiera otra", async () => {
    getAdminProductsPage.mockResolvedValue(result([product("a")], 45, 3, 3));
    await render_({ page: "99" });

    expect(screen.getByText("45 productos · Página 3 de 3")).toBeVisible();
  });

  it("con una sola página no hay paginación ni 'Página 1 de 1'", async () => {
    await render_();

    expect(screen.queryByRole("navigation", { name: "Paginación" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Página/)).not.toBeInTheDocument();
  });

  describe("estados vacíos", () => {
    it("sin ningún producto cargado invita a cargar el primero y no muestra filtros", async () => {
      getAdminProductsPage.mockResolvedValue(result([], 0));
      await render_();

      expect(screen.getByRole("heading", { name: "Todavía no cargaste productos" })).toBeVisible();
      expect(screen.queryByRole("search")).not.toBeInTheDocument();
      expect(screen.queryByRole("table")).not.toBeInTheDocument();
    });

    it("'Cargar el primer producto' no lleva a una página inexistente: está apagado y lo explica", async () => {
      getAdminProductsPage.mockResolvedValue(result([], 0));
      await render_();

      const button = screen.getByRole("button", { name: "Cargar el primer producto" });
      expect(button).toBeDisabled();
      expect(button).toHaveAccessibleDescription("Esta opción llega pronto.");
      expect(screen.queryByRole("link", { name: /Cargar/ })).not.toBeInTheDocument();
    });

    it("con filtros sin resultados lo dice, mantiene los filtros y ofrece limpiarlos", async () => {
      getAdminProductsPage.mockResolvedValue(result([], 0));
      await render_({ q: "zzz", sort: "name" });

      expect(
        screen.getByRole("heading", { name: "No encontramos productos con esos filtros" }),
      ).toBeVisible();
      expect(screen.getByRole("search")).toBeVisible();
      // Las dos salidas (la del formulario y la del estado vacío) conservan el orden elegido.
      for (const name of ["Limpiar filtros", "Ver todos los productos"]) {
        expect(screen.getByRole("link", { name })).toHaveAttribute(
          "href",
          "/admin/productos?sort=name",
        );
      }
    });
  });

  it("si la consulta falla, el error sube al error.tsx del panel", async () => {
    getAdminProductsPage.mockRejectedValue(new Error("db caída"));

    await expect(AdminProductsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "db caída",
    );
  });
});
