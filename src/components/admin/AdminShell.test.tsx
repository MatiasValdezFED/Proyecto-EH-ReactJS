import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AdminShell from "./AdminShell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: vi.fn() } }));

describe("AdminShell (EH-68)", () => {
  it("muestra el encabezado con el nombre del panel, quién ingresó, 'Ver la tienda' y 'Salir'", () => {
    render(
      <AdminShell userName="Marta">
        <p>contenido</p>
      </AdminShell>,
    );
    const header = screen.getByRole("banner");
    expect(within(header).getByText(/Panel/)).toBeVisible();
    expect(within(header).getByText("Marta")).toBeInTheDocument();
    expect(within(header).getByRole("link", { name: "Ver la tienda" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(within(header).getByRole("button", { name: "Salir" })).toBeVisible();
  });

  it("incluye la navegación y el contenido dentro de <main>", () => {
    render(
      <AdminShell userName="Marta">
        <p>contenido</p>
      </AdminShell>,
    );
    expect(screen.getByRole("navigation", { name: "Secciones del panel" })).toBeVisible();
    expect(within(screen.getByRole("main")).getByText("contenido")).toBeVisible();
  });

  it("ofrece saltar al contenido con el teclado", () => {
    render(
      <AdminShell userName="Marta">
        <p>contenido</p>
      </AdminShell>,
    );
    const skip = screen.getByRole("link", { name: "Ir al contenido" });
    expect(skip).toHaveAttribute("href", `#${screen.getByRole("main").id}`);
  });

  it("se marca como pantalla del panel para ocultar el encabezado y el footer de la tienda", () => {
    const { container } = render(
      <AdminShell userName="Marta">
        <p>contenido</p>
      </AdminShell>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-admin-screen");
  });
});
