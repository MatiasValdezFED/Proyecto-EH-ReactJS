import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import ConfirmDialog from "./ConfirmDialog";

function Harness({
  onConfirm = () => {},
  busy = false,
}: {
  onConfirm?: () => void;
  busy?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title="¿Eliminar?"
        confirmLabel="Eliminar"
        onConfirm={onConfirm}
        busy={busy}
        danger
      >
        <p>Esto no se puede deshacer.</p>
      </ConfirmDialog>
    </>
  );
}

describe("ConfirmDialog (EH-74)", () => {
  it("cerrado no dibuja nada", () => {
    render(<Harness />);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("es un alertdialog modal con nombre y descripción", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));

    const dialog = screen.getByRole("alertdialog", { name: "¿Eliminar?" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription("Esto no se puede deshacer.");
  });

  it("al abrir el foco va a Cancelar, la opción segura", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("atrapa el foco con Tab y Shift+Tab", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));

    await user.tab();
    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveFocus();
  });

  it("Escape lo cierra y el foco vuelve al botón que lo abrió", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("Cancelar lo cierra sin confirmar", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirmar llama a onConfirm", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("mientras espera al servidor no se cierra con Escape ni con Cancelar", async () => {
    const user = userEvent.setup();
    render(<Harness busy />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.keyboard("{Escape}");

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
  });

  it("sin acción de confirmar solo informa, con un botón para cerrar", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmDialog open onClose={() => {}} title="Aviso" cancelLabel="Entendido">
        Texto
      </ConfirmDialog>,
    );
    expect(screen.getByRole("button", { name: "Entendido" })).toBeVisible();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await user.keyboard("{Escape}");
  });

  it("muestra el error como alerta", () => {
    render(
      <ConfirmDialog open onClose={() => {}} title="T" error="No pudimos eliminar.">
        Texto
      </ConfirmDialog>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos eliminar.");
  });
});
