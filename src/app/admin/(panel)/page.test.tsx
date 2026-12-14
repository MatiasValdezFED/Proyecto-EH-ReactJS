import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LOW_STOCK_THRESHOLD } from "@/lib/config";
import AdminHomePage, { generateMetadata } from "./page";

const requireAdmin = vi.fn();
const getAdminSummary = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/admin-products", () => ({ getAdminSummary: () => getAdminSummary() }));

const summary = { total: 12, published: 9, hidden: 3, outOfStock: 2, lowStock: 4 };

/** Número que muestra el contador con esa etiqueta. */
function statOf(label: string): string {
  const item = screen.getByText(label).closest("li");
  if (!item) throw new Error(`No hay un contador "${label}"`);
  return within(item).getAllByText(/^\d+$/)[0].textContent ?? "";
}

beforeEach(() => {
  requireAdmin.mockReset();
  getAdminSummary.mockReset();
  requireAdmin.mockResolvedValue({ user: { role: "admin" } });
  getAdminSummary.mockResolvedValue(summary);
});

describe("/admin: inicio con resumen (EH-68)", () => {
  it("verifica la sesión de administradora por su cuenta, sin depender del layout", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login"));
    await expect(AdminHomePage()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
    expect(getAdminSummary).not.toHaveBeenCalled();
  });

  it("el título de la pestaña también verifica la sesión (no delata el panel a un cliente)", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    await expect(generateMetadata()).rejects.toThrow("NEXT_NOT_FOUND");

    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
    expect(await generateMetadata()).toMatchObject({ title: expect.any(String) });
  });

  it("muestra los cinco contadores con los números correctos", async () => {
    render(await AdminHomePage());

    expect(screen.getByRole("heading", { level: 1, name: "Inicio" })).toBeVisible();
    expect(statOf("Productos en total")).toBe("12");
    expect(statOf("Publicados")).toBe("9");
    expect(statOf("Ocultos")).toBe("3");
    expect(statOf("Agotados")).toBe("2");
    expect(statOf("Con stock bajo")).toBe("4");
  });

  it("explica el umbral del stock bajo con la constante del sitio", async () => {
    render(await AdminHomePage());
    expect(screen.getByText(`Quedan ${LOW_STOCK_THRESHOLD} o menos`)).toBeVisible();
  });

  it("destaca agotados y stock bajo solo cuando hay alguno", async () => {
    const { unmount } = render(await AdminHomePage());
    expect(screen.getByText("2")).toHaveAttribute("data-tone", "error");
    expect(screen.getByText("4")).toHaveAttribute("data-tone", "warning");
    unmount();

    getAdminSummary.mockResolvedValue({ ...summary, outOfStock: 0, lowStock: 0 });
    render(await AdminHomePage());
    expect(screen.getAllByText("0")[0]).toHaveAttribute("data-tone", "neutral");
    expect(screen.getAllByText("0")[1]).toHaveAttribute("data-tone", "neutral");
  });

  it("sin productos muestra un estado vacío en lugar de ceros", async () => {
    getAdminSummary.mockResolvedValue({
      total: 0,
      published: 0,
      hidden: 0,
      outOfStock: 0,
      lowStock: 0,
    });
    render(await AdminHomePage());

    expect(screen.getByRole("heading", { name: "Todavía no cargaste productos" })).toBeVisible();
    expect(screen.queryByText("Publicados")).not.toBeInTheDocument();
  });

  it("ofrece los accesos a cargar y ver productos", async () => {
    render(await AdminHomePage());

    expect(screen.getByText("Cargar producto")).toBeVisible();
    expect(screen.getByText("Ver mis productos")).toBeVisible();
  });

  it("'Ver mis productos' lleva a la lista (EH-71)", async () => {
    render(await AdminHomePage());

    expect(screen.getByRole("link", { name: /Ver mis productos/ })).toHaveAttribute(
      "href",
      "/admin/productos",
    );
  });

  it("'Cargar producto' no es un enlace hasta que exista la pantalla de alta (EH-72)", async () => {
    render(await AdminHomePage());

    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getAllByText("Próximamente")).toHaveLength(1);
  });

  it("si la consulta falla, el error sube al error.tsx del panel", async () => {
    getAdminSummary.mockRejectedValue(new Error("db caída"));
    await expect(AdminHomePage()).rejects.toThrow("db caída");
  });
});
