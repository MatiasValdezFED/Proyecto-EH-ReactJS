import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSession = vi.fn();
const isGoogleConfigured = vi.fn();
vi.mock("@/lib/session", () => ({ getSession: () => getSession() }));
vi.mock("@/lib/auth-options", () => ({
  isGoogleConfigured: (...args: unknown[]) => isGoogleConfigured(...args),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));
vi.mock("@/components/auth/GoogleSignInButton", () => ({
  default: ({ returnTo, errorUrl }: { returnTo: string; errorUrl: string }) => (
    <button type="button" data-return-to={returnTo} data-error-url={errorUrl}>
      Ingresar con Google
    </button>
  ),
}));

import IngresarPage, { metadata } from "./page";

const render_ = async (params: Record<string, string | string[] | undefined> = {}) =>
  render(await IngresarPage({ searchParams: Promise.resolve(params) }));

beforeEach(() => {
  vi.clearAllMocks();
  getSession.mockResolvedValue(null);
  isGoogleConfigured.mockReturnValue(true);
});

describe("/ingresar (EH-66)", () => {
  it("explica que es opcional y muestra el botón de Google", async () => {
    await render_();
    expect(screen.getByRole("heading", { level: 1, name: "Ingresar" })).toBeVisible();
    expect(screen.getByText(/podés comprar sin cuenta/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Ingresar con Google" })).toBeVisible();
  });

  it("enlaza la política de privacidad", async () => {
    await render_();
    expect(screen.getByRole("link", { name: "política de privacidad" })).toHaveAttribute(
      "href",
      "/privacidad",
    );
  });

  it("le pasa al botón el destino de retorno cuando es una ruta propia", async () => {
    await render_({ volver: "/category/lanas" });
    const button = screen.getByRole("button", { name: "Ingresar con Google" });
    expect(button).toHaveAttribute("data-return-to", "/category/lanas");
    expect(button).toHaveAttribute(
      "data-error-url",
      "/ingresar?error=google&volver=%2Fcategory%2Flanas",
    );
    expect(screen.getByRole("link", { name: "Seguir sin ingresar" })).toHaveAttribute(
      "href",
      "/category/lanas",
    );
  });

  it.each([
    "https://evil.example/robo",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
  ])("rechaza el destino externo %j y vuelve a la home (sin open redirect)", async (volver) => {
    await render_({ volver });
    expect(screen.getByRole("button", { name: "Ingresar con Google" })).toHaveAttribute(
      "data-return-to",
      "/",
    );
    expect(screen.getByRole("link", { name: "Seguir sin ingresar" })).toHaveAttribute("href", "/");
  });

  it("quien ya ingresó vuelve al destino sin ver la pantalla", async () => {
    getSession.mockResolvedValue({ user: { role: "customer" } });
    await expect(
      IngresarPage({ searchParams: Promise.resolve({ volver: "/cart" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/cart");
  });

  it("a quien ya ingresó con un destino externo lo manda a la home, no afuera", async () => {
    getSession.mockResolvedValue({ user: { role: "customer" } });
    await expect(
      IngresarPage({ searchParams: Promise.resolve({ volver: "https://evil.example" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/");
  });

  it("si Google rechazó el ingreso muestra un único mensaje genérico", async () => {
    await render_({ error: "account_not_linked" });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("No pudimos completar el ingreso con Google");
    // No revela por qué: tampoco que el email tenga una cuenta (por ejemplo, la de la administradora).
    expect(alert.textContent).not.toMatch(/vincul|existe|admin|ya tiene/i);
  });

  it("sin error no muestra alerta", async () => {
    await render_();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("si Google no está configurado (Preview) lo dice y deja seguir sin cuenta", async () => {
    isGoogleConfigured.mockReturnValue(false);
    await render_();
    expect(screen.queryByRole("button", { name: "Ingresar con Google" })).not.toBeInTheDocument();
    expect(screen.getByText(/no está disponible en este momento/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Seguir sin ingresar" })).toBeVisible();
  });

  it("no se indexa", () => {
    expect(metadata.robots).toEqual({ index: false, follow: true });
  });
});
