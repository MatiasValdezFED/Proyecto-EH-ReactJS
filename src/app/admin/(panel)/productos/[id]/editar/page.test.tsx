import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
const getAdminProductById = vi.fn();
const notFound = vi.fn(() => {
  throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
});
const form = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/admin-products", () => ({
  getAdminProductById: (...args: unknown[]) => getAdminProductById(...args),
}));
vi.mock("next/navigation", () => ({ notFound: () => notFound() }));
const actions = vi.fn();
vi.mock("@/components/admin/products/ProductActions", () => ({
  default: (props: { productId: string; published: boolean; afterDelete?: string }) => {
    actions(props);
    return <div data-testid="acciones" />;
  },
}));
vi.mock("@/components/admin/products/ProductForm", () => ({
  default: (props: { product?: { id: string } }) => {
    form(props);
    return <form aria-label="Editar un producto" />;
  },
}));

import EditProductPage, { generateMetadata } from "./page";

const product = {
  id: "firestore-1",
  title: "Lana merino",
  description: "Suave",
  priceCents: 150000,
  stock: 20,
  imageUrl: "/images/products/lanas.svg",
  category: "lanas",
  published: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};
const render_ = async (id = "firestore-1") =>
  render(await EditProductPage({ params: Promise.resolve({ id }) }));

beforeEach(() => {
  vi.clearAllMocks();
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  getAdminProductById.mockResolvedValue(product);
});

describe("/admin/productos/[id]/editar (EH-73)", () => {
  it("verifica la sesión de administradora por su cuenta, antes de consultar", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login"));
    await expect(render_()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
    expect(getAdminProductById).not.toHaveBeenCalled();
  });

  it("un cliente sin rol admin no obtiene ni el título", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(generateMetadata()).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("un id inexistente responde not-found", async () => {
    getAdminProductById.mockResolvedValue(null);
    await expect(render_("nada")).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(getAdminProductById).toHaveBeenCalledWith("nada");
  });

  it("muestra el título y el formulario precargado, sin pasarle fechas ni datos de más", async () => {
    await render_();
    expect(screen.getByRole("heading", { level: 1, name: "Editar producto" })).toBeVisible();
    expect(screen.getByText("Lana merino")).toBeVisible();
    expect(screen.getByRole("form", { name: "Editar un producto" })).toBeInTheDocument();
    expect(form.mock.calls[0][0].product).toEqual({
      id: "firestore-1",
      title: "Lana merino",
      category: "lanas",
      description: "Suave",
      priceCents: 150000,
      stock: 20,
      imageUrl: "/images/products/lanas.svg",
      published: true,
    });
    expect(await generateMetadata()).toEqual({ title: "Editar producto" });
  });

  it("ofrece ocultar/mostrar y eliminar (EH-74); al eliminar vuelve a la lista", async () => {
    getAdminProductById.mockResolvedValue({ ...product, published: false });
    await render_();
    expect(screen.getByRole("heading", { name: /Retirar de la venta/ })).toBeVisible();
    expect(actions).toHaveBeenCalledWith({
      productId: "firestore-1",
      title: "Lana merino",
      published: false,
      afterDelete: "list",
    });
  });
});
