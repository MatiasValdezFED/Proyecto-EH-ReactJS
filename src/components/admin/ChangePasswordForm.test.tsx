import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ChangePasswordForm from "./ChangePasswordForm";

const changePassword = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/auth-client", () => ({
  authClient: { changePassword: (...args: unknown[]) => changePassword(...args) },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const CURRENT = "clave-actual-123";
const NEXT = "una-clave-nueva-bien-larga";

async function fill(current: string, next: string, again: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Contraseña actual"), current);
  await user.type(screen.getByLabelText("Contraseña nueva"), next);
  await user.type(screen.getByLabelText("Repetí la contraseña nueva"), again);
  await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }));
  return user;
}

beforeEach(() => {
  changePassword.mockReset();
  refresh.mockReset();
});

describe("ChangePasswordForm (EH-68)", () => {
  it("usa los autoComplete correctos para los gestores de contraseñas", () => {
    render(<ChangePasswordForm />);
    expect(screen.getByLabelText("Contraseña actual")).toHaveAttribute(
      "autocomplete",
      "current-password",
    );
    expect(screen.getByLabelText("Contraseña nueva")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
    expect(screen.getByLabelText("Repetí la contraseña nueva")).toHaveAttribute(
      "autocomplete",
      "new-password",
    );
  });

  it("muestra el mínimo de caracteres como ayuda", () => {
    render(<ChangePasswordForm />);
    expect(screen.getByText(/al menos 12 caracteres/i)).toBeVisible();
  });

  it("muestra y oculta las contraseñas con la casilla", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordForm />);
    expect(screen.getByLabelText("Contraseña nueva")).toHaveAttribute("type", "password");

    await user.click(screen.getByLabelText("Mostrar las contraseñas"));
    expect(screen.getByLabelText("Contraseña actual")).toHaveAttribute("type", "text");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveAttribute("type", "text");

    await user.click(screen.getByLabelText("Mostrar las contraseñas"));
    expect(screen.getByLabelText("Contraseña nueva")).toHaveAttribute("type", "password");
  });

  it("con campos vacíos no envía y avisa en cada campo", async () => {
    const user = userEvent.setup();
    render(<ChangePasswordForm />);

    await user.click(screen.getByRole("button", { name: "Cambiar contraseña" }));

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Contraseña actual")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Escribí tu contraseña actual.")).toBeVisible();
    expect(screen.getByLabelText("Contraseña actual")).toHaveFocus();
  });

  it("rechaza una contraseña nueva corta sin llamar al servidor", async () => {
    render(<ChangePasswordForm />);
    await fill(CURRENT, "corta-123", "corta-123");

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("al menos 12 caracteres");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveFocus();
  });

  it("rechaza si la repetición no coincide", async () => {
    render(<ChangePasswordForm />);
    await fill(CURRENT, NEXT, `${NEXT}x`);

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByText("Las contraseñas no coinciden.")).toBeVisible();
  });

  it("rechaza una nueva igual a la actual", async () => {
    render(<ChangePasswordForm />);
    await fill(NEXT, NEXT, NEXT);

    expect(changePassword).not.toHaveBeenCalled();
    expect(screen.getByText(/distinta de la actual/)).toBeVisible();
  });

  it("cambia la contraseña: envía la actual y la nueva, cierra las otras sesiones y limpia el formulario", async () => {
    changePassword.mockResolvedValue({ data: {}, error: null });
    render(<ChangePasswordForm />);

    await fill(CURRENT, NEXT, NEXT);

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Listo"));
    expect(changePassword).toHaveBeenCalledWith({
      currentPassword: CURRENT,
      newPassword: NEXT,
      revokeOtherSessions: true,
    });
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByLabelText("Contraseña actual")).toHaveValue("");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveValue("");
    expect(screen.getByLabelText("Repetí la contraseña nueva")).toHaveValue("");
  });

  it("si la actual es incorrecta lo dice en ese campo y lo enfoca", async () => {
    changePassword.mockResolvedValue({
      data: null,
      error: { status: 400, code: "INVALID_PASSWORD", message: "Invalid password" },
    });
    render(<ChangePasswordForm />);

    await fill("no-es-la-actual-1", NEXT, NEXT);

    expect(await screen.findByText("La contraseña actual no es correcta.")).toBeVisible();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("Contraseña actual")).toHaveFocus());
    expect(screen.getByLabelText("Contraseña actual")).toHaveValue("");
  });

  it("con demasiados intentos muestra el mismo aviso que el ingreso", async () => {
    changePassword.mockResolvedValue({ data: null, error: { status: 429 } });
    render(<ChangePasswordForm />);

    await fill(CURRENT, NEXT, NEXT);

    expect(await screen.findByRole("alert")).toHaveTextContent("Demasiados intentos");
  });

  it("ante otro error avisa sin mostrar detalles técnicos", async () => {
    changePassword.mockResolvedValue({ data: null, error: { status: 500, message: "boom SQL" } });
    render(<ChangePasswordForm />);

    await fill(CURRENT, NEXT, NEXT);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No pudimos cambiar la contraseña");
    expect(alert).not.toHaveTextContent("boom");
  });

  it("si falla la conexión avisa y conserva lo escrito para reintentar", async () => {
    changePassword.mockRejectedValue(new Error("network"));
    render(<ChangePasswordForm />);

    await fill(CURRENT, NEXT, NEXT);

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos conectar");
    expect(screen.getByLabelText("Contraseña nueva")).toHaveValue(NEXT);
  });

  it("mientras espera bloquea el botón y los campos (no se envía dos veces)", async () => {
    let finish: (value: unknown) => void = () => {};
    changePassword.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<ChangePasswordForm />);

    await fill(CURRENT, NEXT, NEXT);

    expect(screen.getByRole("button", { name: "Guardando..." })).toBeDisabled();
    expect(screen.getByLabelText("Contraseña nueva")).toBeDisabled();
    expect(changePassword).toHaveBeenCalledTimes(1);

    finish({ data: {}, error: null });
    await waitFor(() => expect(screen.getByRole("status")).toBeVisible());
  });
});
