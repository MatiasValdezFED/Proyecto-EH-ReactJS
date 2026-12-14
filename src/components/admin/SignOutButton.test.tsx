import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SignOutButton from "./SignOutButton";

const signOut = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/auth-client", () => ({
  authClient: { signOut: (...args: unknown[]) => signOut(...args) },
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));

beforeEach(() => {
  signOut.mockReset();
  replace.mockReset();
  refresh.mockReset();
});

describe("SignOutButton (EH-68)", () => {
  it("se llama Salir por defecto y acepta otro texto", () => {
    const { rerender } = render(<SignOutButton />);
    expect(screen.getByRole("button", { name: "Salir" })).toBeVisible();
    rerender(<SignOutButton>Cerrar sesión</SignOutButton>);
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
  });

  it("cierra la sesión y vuelve al login", async () => {
    signOut.mockResolvedValue({ data: { success: true }, error: null });
    render(<SignOutButton />);

    await userEvent.click(screen.getByRole("button", { name: "Salir" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/login"));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalled();
  });

  it("muestra que está ocupado y no permite un segundo clic mientras espera", async () => {
    let finish: (value: unknown) => void = () => {};
    signOut.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const user = userEvent.setup();
    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Salir" }));
    expect(screen.getByRole("button", { name: "Salir" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Salir" }));
    expect(signOut).toHaveBeenCalledTimes(1);

    finish({ data: {}, error: null });
    await waitFor(() => expect(replace).toHaveBeenCalled());
  });

  it("si el servidor rechaza, avisa y no va al login (la sesión sigue abierta)", async () => {
    signOut.mockResolvedValue({ data: null, error: { status: 500 } });
    render(<SignOutButton />);

    await userEvent.click(screen.getByRole("button", { name: "Salir" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cerrar la sesión");
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Salir" })).toBeEnabled();
  });

  it("si falla la conexión, avisa y deja reintentar", async () => {
    signOut.mockRejectedValueOnce(new Error("network"));
    signOut.mockResolvedValueOnce({ data: {}, error: null });
    const user = userEvent.setup();
    render(<SignOutButton />);

    await user.click(screen.getByRole("button", { name: "Salir" }));
    expect(await screen.findByRole("alert")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Salir" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/login"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
