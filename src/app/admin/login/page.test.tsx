import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_HOME } from "@/lib/admin-paths";
import AdminLoginPage, { metadata } from "./page";

const getSession = vi.fn();
vi.mock("@/lib/session", () => ({ getSession: () => getSession() }));
vi.mock("@/components/admin/AdminLoginForm", () => ({
  default: () => <form aria-label="Formulario de ingreso" />,
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));

beforeEach(() => {
  getSession.mockReset();
});

describe("/admin/login", () => {
  it("muestra el formulario sin sesión", async () => {
    getSession.mockResolvedValue(null);
    render(await AdminLoginPage());
    expect(
      screen.getByRole("heading", { level: 1, name: "Ingresar al panel" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Formulario de ingreso" })).toBeInTheDocument();
  });

  it("manda al panel a quien ya ingresó como administradora", async () => {
    getSession.mockResolvedValue({ user: { role: "admin" } });
    await expect(AdminLoginPage()).rejects.toThrow(`NEXT_REDIRECT:${ADMIN_HOME}`);
  });

  it("a un cliente le muestra el formulario: no tiene cómo entrar al panel", async () => {
    getSession.mockResolvedValue({ user: { role: "customer" } });
    render(await AdminLoginPage());
    expect(screen.getByRole("form", { name: "Formulario de ingreso" })).toBeInTheDocument();
  });

  it("no se indexa", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
