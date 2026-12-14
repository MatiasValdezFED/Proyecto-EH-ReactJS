import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminAccountPage, { generateMetadata } from "./page";

const requireAdmin = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { changePassword: vi.fn(), signOut: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

beforeEach(() => {
  requireAdmin.mockReset();
  requireAdmin.mockResolvedValue({ user: { role: "admin", email: "duena@example.com" } });
});

describe("/admin/cuenta (EH-68)", () => {
  it("verifica la sesión de administradora por su cuenta, sin depender del layout", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login"));
    await expect(AdminAccountPage()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
  });

  it("el título de la pestaña también verifica la sesión", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_NOT_FOUND"));
    await expect(generateMetadata()).rejects.toThrow("NEXT_NOT_FOUND");

    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
    expect(await generateMetadata()).toEqual({ title: "Mi cuenta" });
  });

  it("permite cambiar la contraseña y cerrar la sesión", async () => {
    render(await AdminAccountPage());

    expect(screen.getByRole("heading", { level: 1, name: "Mi cuenta" })).toBeVisible();
    expect(screen.getByRole("form", { name: "Cambiar la contraseña" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Cambiar contraseña" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
  });

  it("dice con qué cuenta se ingresó", async () => {
    render(await AdminAccountPage());
    expect(screen.getByText("duena@example.com")).toBeVisible();
  });
});
