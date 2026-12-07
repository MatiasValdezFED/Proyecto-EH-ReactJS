import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_QUERY_LENGTH } from "@/lib/catalog-search";
import HeaderSearch from "./HeaderSearch";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

describe("HeaderSearch", () => {
  beforeEach(() => router.push.mockClear());

  it("cerrado: el campo no se alcanza y el botón avisa que está colapsado", () => {
    render(<HeaderSearch />);

    const toggle = screen.getByRole("button", { name: "Abrir búsqueda" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument(); // aria-hidden + inert
    expect(screen.getByRole("search", { hidden: true })).toHaveAttribute("inert");
  });

  it("al abrir, el foco pasa al campo y aria-expanded pasa a true", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);

    await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));

    expect(screen.getByRole("button", { name: "Abrir búsqueda" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("searchbox", { name: "Buscar productos" })).toHaveFocus();
  });

  it("envía a /?q=… con el texto normalizado y se cierra", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);
    await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));

    await user.type(screen.getByRole("searchbox"), "  lana merino  {Enter}");

    expect(router.push).toHaveBeenCalledWith("/?q=lana+merino");
    expect(screen.getByRole("button", { name: "Abrir búsqueda" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("button", { name: "Abrir búsqueda" })).toHaveFocus();
  });

  it("también envía con el botón Buscar", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);
    await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));

    await user.type(screen.getByRole("searchbox"), "cierre");
    await user.click(screen.getByRole("button", { name: "Buscar" }));

    expect(router.push).toHaveBeenCalledWith("/?q=cierre");
  });

  it("sin texto no navega y la barra queda abierta", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);
    await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));

    await user.type(screen.getByRole("searchbox"), "   {Enter}");

    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("escapa los caracteres especiales de la URL", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);
    await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));

    await user.type(screen.getByRole("searchbox"), "a&b=c{Enter}");

    expect(router.push).toHaveBeenCalledWith("/?q=a%26b%3Dc");
  });

  it("Esc y el botón Cerrar cierran y devuelven el foco al ícono", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);
    const toggle = screen.getByRole("button", { name: "Abrir búsqueda" });

    await user.click(toggle);
    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();

    await user.click(toggle);
    await user.click(screen.getByRole("button", { name: "Cerrar búsqueda" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("limita el largo al mismo máximo que el catálogo", async () => {
    const user = userEvent.setup();
    render(<HeaderSearch />);
    await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));

    expect(screen.getByRole("searchbox")).toHaveAttribute("maxlength", String(MAX_QUERY_LENGTH));
  });

  it("sin JavaScript el formulario igual envía ?q= a la home", () => {
    render(<HeaderSearch />);

    const form = screen.getByRole("search", { hidden: true });
    expect(form).toHaveAttribute("action", "/");
    expect(form).toHaveAttribute("method", "get");
    expect(form.querySelector("input")).toHaveAttribute("name", "q");
  });
});
