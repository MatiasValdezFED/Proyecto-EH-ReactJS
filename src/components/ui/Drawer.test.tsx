import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Drawer from "./Drawer";

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <Drawer
        open={open}
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        title="Menú"
      >
        <a href="/uno">Uno</a>
        <a href="/dos">Dos</a>
      </Drawer>
    </>
  );
}

describe("Drawer", () => {
  afterEach(() => {
    document.body.style.overflow = "";
  });

  it("cerrado: queda oculto a lectores de pantalla y sin foco posible (inert)", () => {
    render(<Harness />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(dialog.parentElement).toHaveAttribute("aria-hidden", "true");
    expect(dialog.parentElement).toHaveAttribute("inert");
    expect(dialog.parentElement).toHaveAttribute("data-open", "false");
  });

  it("se dibuja en el body, fuera del contenedor donde se usa", () => {
    const { container } = render(<Harness />);

    const dialog = screen.getByRole("dialog", { hidden: true });
    expect(container.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
  });

  it("abierto: es un diálogo modal con nombre, y el foco entra al primer control", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Abrir" }));

    const dialog = screen.getByRole("dialog", { name: "Menú" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.parentElement).not.toHaveAttribute("inert");
    expect(dialog.parentElement).toHaveAttribute("data-open", "true");
    expect(screen.getByRole("button", { name: "Cerrar" })).toHaveFocus();
  });

  it("bloquea el desplazamiento de la página mientras está abierto y lo restaura al cerrar", async () => {
    const user = userEvent.setup();
    document.body.style.overflow = "scroll";
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(document.body.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(document.body.style.overflow).toBe("scroll");
  });

  it("Esc lo cierra y el foco vuelve al botón que lo abrió", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByRole("button", { name: "Abrir" });

    await user.click(opener);
    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("el botón Cerrar y tocar el fondo también lo cierran", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Abrir" }));
    const backdrop = screen.getByRole("dialog").previousElementSibling as HTMLElement;
    await user.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("atrapa el foco: Tab del último control vuelve al primero y Shift+Tab hace lo inverso", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));

    const close = screen.getByRole("button", { name: "Cerrar" });
    const uno = screen.getByRole("link", { name: "Uno" });
    const dos = screen.getByRole("link", { name: "Dos" });

    expect(close).toHaveFocus();
    await user.tab();
    expect(uno).toHaveFocus();
    await user.tab();
    expect(dos).toHaveFocus();
    await user.tab(); // del último al primero, sin salir del panel
    expect(close).toHaveFocus();
    await user.tab({ shift: true }); // del primero al último
    expect(dos).toHaveFocus();
  });

  it("si el foco quedó fuera del panel, Tab lo devuelve adentro", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Abrir" });
    await user.click(opener);

    opener.focus();
    await user.tab();

    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);
  });

  it("el lado define desde dónde entra", () => {
    render(
      <Drawer open={false} onClose={() => {}} title="Carrito" side="left">
        <p>Contenido</p>
      </Drawer>,
    );

    expect(screen.getByRole("dialog", { hidden: true }).parentElement).toHaveAttribute(
      "data-side",
      "left",
    );
  });

  it("acepta un id para que un botón lo referencie con aria-controls", () => {
    render(
      <Drawer open={false} onClose={() => {}} title="Menú" id="mi-panel">
        <p>Contenido</p>
      </Drawer>,
    );

    expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute("id", "mi-panel");
  });
});
