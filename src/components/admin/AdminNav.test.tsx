import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminNav from "./AdminNav";

let pathname: string | null = "/admin";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

beforeEach(() => {
  pathname = "/admin";
});

describe("AdminNav (EH-68)", () => {
  it("es una navegación con nombre y enlaza a Inicio, Productos y Mi cuenta", () => {
    render(<AdminNav />);
    const nav = screen.getByRole("navigation", { name: "Secciones del panel" });
    expect(nav).toContainElement(screen.getByRole("link", { name: "Inicio" }));
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Mi cuenta" })).toHaveAttribute(
      "href",
      "/admin/cuenta",
    );
  });

  it("marca Inicio como la página actual en /admin", () => {
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Mi cuenta" })).not.toHaveAttribute("aria-current");
  });

  it("marca Mi cuenta en /admin/cuenta y deja Inicio sin marcar", () => {
    pathname = "/admin/cuenta";
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Mi cuenta" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Inicio" })).not.toHaveAttribute("aria-current");
  });

  it("una subpágina mantiene marcada su sección", () => {
    pathname = "/admin/cuenta/algo";
    render(<AdminNav />);
    expect(screen.getByRole("link", { name: "Mi cuenta" })).toHaveAttribute("aria-current", "page");
  });

  it("no marca nada si no se conoce la ruta", () => {
    pathname = null;
    render(<AdminNav />);
    expect(document.querySelector("[aria-current]")).toBeNull();
  });
});
