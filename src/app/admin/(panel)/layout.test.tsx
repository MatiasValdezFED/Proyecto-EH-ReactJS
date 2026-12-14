import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PanelLayout from "./layout";

const getSessionApi = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({
  auth: { api: { getSession: (...args: unknown[]) => getSessionApi(...args) } },
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/auth-client", () => ({ authClient: { signOut: vi.fn() } }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

const sessionOf = (role: string) => ({
  session: { id: "s1" },
  user: { id: "u1", role, name: "Marta" },
});
const page = <p>contenido del panel</p>;

beforeEach(() => {
  getSessionApi.mockReset();
});

describe("layout del panel (EH-67)", () => {
  it("un anónimo va a /admin/login", async () => {
    getSessionApi.mockResolvedValue(null);
    await expect(PanelLayout({ children: page })).rejects.toThrow("NEXT_REDIRECT:/admin/login");
  });

  it("un cliente recibe 404 y no ve el contenido", async () => {
    getSessionApi.mockResolvedValue(sessionOf("customer"));
    await expect(PanelLayout({ children: page })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("la administradora ve el contenido", async () => {
    getSessionApi.mockResolvedValue(sessionOf("admin"));
    render(await PanelLayout({ children: page }));
    expect(screen.getByText("contenido del panel")).toBeInTheDocument();
  });

  it("rodea la pantalla con la estructura del panel: encabezado con el nombre, navegación y 'Salir' (EH-68)", async () => {
    getSessionApi.mockResolvedValue(sessionOf("admin"));
    render(await PanelLayout({ children: page }));

    expect(screen.getByRole("banner")).toHaveTextContent("Marta");
    expect(screen.getByRole("navigation", { name: "Secciones del panel" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Salir" })).toBeVisible();
    expect(screen.getByRole("main")).toHaveTextContent("contenido del panel");
  });

  it("a un cliente no le arma la estructura del panel: responde 404 sin renderizarla (EH-68)", async () => {
    getSessionApi.mockResolvedValue(sessionOf("customer"));
    await expect(PanelLayout({ children: page })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
