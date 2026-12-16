import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const social = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth-client", () => ({ authClient: { signIn: { social } } }));

import GoogleSignInButton from "./GoogleSignInButton";

const props = { returnTo: "/category/lanas", errorUrl: "/ingresar?error=google" };

beforeEach(() => {
  social.mockReset();
  social.mockResolvedValue({ data: { url: "https://accounts.google.com/x", redirect: true } });
});

describe("GoogleSignInButton (EH-66)", () => {
  it("pide el ingreso con Google y le pasa el destino de retorno y el de error", async () => {
    const user = userEvent.setup();
    render(<GoogleSignInButton {...props} />);
    await user.click(screen.getByRole("button", { name: "Ingresar con Google" }));

    expect(social).toHaveBeenCalledWith({
      provider: "google",
      callbackURL: "/category/lanas",
      errorCallbackURL: "/ingresar?error=google",
    });
  });

  it("mientras conecta se bloquea y no manda dos pedidos", async () => {
    const user = userEvent.setup();
    social.mockReturnValue(new Promise(() => undefined));
    render(<GoogleSignInButton {...props} />);
    await user.dblClick(screen.getByRole("button", { name: "Ingresar con Google" }));

    expect(social).toHaveBeenCalledTimes(1);
    expect(
      await screen.findByRole("button", { name: /Conectando con Google/ }),
    ).toBeInTheDocument();
  });

  it("si Better Auth devuelve un error lo avisa y deja volver a intentar", async () => {
    const user = userEvent.setup();
    social.mockResolvedValue({ error: { status: 500 } });
    render(<GoogleSignInButton {...props} />);
    await user.click(screen.getByRole("button", { name: "Ingresar con Google" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos conectar con Google");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Ingresar con Google" })).toBeEnabled(),
    );
    await user.click(screen.getByRole("button", { name: "Ingresar con Google" }));
    expect(social).toHaveBeenCalledTimes(2);
  });

  it("si se cae la conexión también lo avisa", async () => {
    const user = userEvent.setup();
    social.mockRejectedValue(new Error("network"));
    render(<GoogleSignInButton {...props} />);
    await user.click(screen.getByRole("button", { name: "Ingresar con Google" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
