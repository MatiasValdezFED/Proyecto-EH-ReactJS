import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_HOME } from "@/lib/admin-paths";
import AdminLoginForm from "./AdminLoginForm";

const signInEmail = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/auth-client", () => ({
  authClient: { signIn: { email: (...args: unknown[]) => signInEmail(...args) } },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

const GENERIC = "Email o contraseña incorrectos";

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Ingresar" }));
}

beforeEach(() => {
  signInEmail.mockReset();
  replace.mockReset();
  refresh.mockReset();
});

describe("AdminLoginForm", () => {
  it("usa los autoComplete correctos para el navegador y los gestores de contraseñas", () => {
    render(<AdminLoginForm />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete", "username");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "current-password");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password");
  });

  it("muestra y oculta la contraseña con el botón", async () => {
    const user = userEvent.setup();
    render(<AdminLoginForm />);

    await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "password");
  });

  it("no envía con campos vacíos y avisa", async () => {
    const user = userEvent.setup();
    render(<AdminLoginForm />);

    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(signInEmail).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Completá tu email y tu contraseña.");
  });

  it("ingresa y va al panel", async () => {
    signInEmail.mockResolvedValue({ data: {}, error: null });
    render(<AdminLoginForm />);

    await fillAndSubmit(" duena@example.com ", "una-clave-larga-123");

    await waitFor(() => expect(replace).toHaveBeenCalledWith(ADMIN_HOME));
    expect(refresh).toHaveBeenCalled();
    expect(signInEmail).toHaveBeenCalledWith({
      email: "duena@example.com",
      password: "una-clave-larga-123",
    });
  });

  it("muestra el mismo error genérico sin importar el motivo del rechazo", async () => {
    for (const status of [400, 401, 403]) {
      signInEmail.mockResolvedValueOnce({
        data: null,
        error: { status, code: "ALGO_INTERNO", message: "Invalid email or password" },
      });
      const { unmount } = render(<AdminLoginForm />);

      await fillAndSubmit("nadie@example.com", "clave-incorrecta-1");

      expect(await screen.findByRole("alert")).toHaveTextContent(GENERIC);
      unmount();
    }
    expect(replace).not.toHaveBeenCalled();
  });

  it("tras un error limpia la contraseña, enfoca el campo y marca ambos como inválidos", async () => {
    signInEmail.mockResolvedValue({ data: null, error: { status: 401 } });
    render(<AdminLoginForm />);

    await fillAndSubmit("duena@example.com", "clave-incorrecta-1");

    const password = screen.getByLabelText("Contraseña");
    await waitFor(() => expect(password).toHaveValue(""));
    expect(password).toHaveFocus();
    expect(password).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(password).toHaveAttribute("aria-describedby", screen.getByRole("alert").id);
  });

  it("avisa que hay demasiados intentos con un 429", async () => {
    signInEmail.mockResolvedValue({ data: null, error: { status: 429 } });
    render(<AdminLoginForm />);

    await fillAndSubmit("duena@example.com", "clave-incorrecta-1");

    expect(await screen.findByRole("alert")).toHaveTextContent(/Demasiados intentos/);
  });

  it("avisa si no hay conexión", async () => {
    signInEmail.mockRejectedValue(new Error("fetch failed"));
    render(<AdminLoginForm />);

    await fillAndSubmit("duena@example.com", "una-clave-larga-123");

    expect(await screen.findByRole("alert")).toHaveTextContent(/No pudimos conectar/);
  });

  it("bloquea los campos y muestra el estado de carga mientras espera", async () => {
    let finish: (value: unknown) => void = () => {};
    signInEmail.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<AdminLoginForm />);

    await fillAndSubmit("duena@example.com", "una-clave-larga-123");

    expect(await screen.findByRole("button", { name: /Ingresando/ })).toBeDisabled();
    expect(screen.getByLabelText("Email")).toBeDisabled();
    finish({ data: {}, error: null });
    await waitFor(() => expect(replace).toHaveBeenCalled());
  });
});
