import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAdmin = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/components/admin/products/ProductForm", () => ({
  default: () => <form aria-label="Cargar un producto" />,
}));

import NewProductPage, { generateMetadata } from "./page";

beforeEach(() => {
  requireAdmin.mockReset();
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
});

describe("/admin/productos/nuevo (EH-72)", () => {
  it("verifica la sesión de administradora por su cuenta", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login"));
    await expect(NewProductPage()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
  });

  it("un cliente sin rol admin no obtiene ni el título", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_HTTP_ERROR_FALLBACK;404"));
    await expect(generateMetadata()).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });

  it("muestra el título y el formulario", async () => {
    render(await NewProductPage());
    expect(screen.getByRole("heading", { level: 1, name: "Cargar un producto" })).toBeVisible();
    expect(screen.getByRole("form", { name: "Cargar un producto" })).toBeInTheDocument();
    expect(await generateMetadata()).toEqual({ title: "Cargar un producto" });
  });
});
