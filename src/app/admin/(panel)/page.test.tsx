import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminHomePage from "./page";

const requireAdmin = vi.fn();
vi.mock("@/lib/session", () => ({ requireAdmin: () => requireAdmin() }));

beforeEach(() => {
  requireAdmin.mockReset();
});

describe("/admin (provisorio)", () => {
  it("verifica la sesión de administradora por su cuenta, sin depender del layout", async () => {
    requireAdmin.mockRejectedValue(new Error("NEXT_REDIRECT:/admin/login"));
    await expect(AdminHomePage()).rejects.toThrow("NEXT_REDIRECT:/admin/login");
  });

  it("muestra el panel a la administradora", async () => {
    requireAdmin.mockResolvedValue({ user: { role: "admin" } });
    render(await AdminHomePage());
    expect(
      screen.getByRole("heading", { level: 1, name: "Panel de administración" }),
    ).toBeVisible();
  });
});
