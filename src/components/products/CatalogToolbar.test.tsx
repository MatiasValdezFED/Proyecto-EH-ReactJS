import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CatalogToolbar from "./CatalogToolbar";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/category/hilos",
}));

describe("CatalogToolbar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    replace.mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("al escribir actualiza la URL una sola vez, 300 ms después de la última tecla", () => {
    render(<CatalogToolbar sort="name" />);
    const input = screen.getByRole("searchbox", { name: "Buscar productos" });

    fireEvent.change(input, { target: { value: "r" } });
    act(() => vi.advanceTimersByTime(200));
    fireEvent.change(input, { target: { value: "rojo" } });
    act(() => vi.advanceTimersByTime(299));
    expect(replace).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/category/hilos?q=rojo", { scroll: false });
  });

  it("al cambiar el orden conserva la búsqueda en la URL", () => {
    render(<CatalogToolbar query="rojo" sort="name" />);

    fireEvent.change(screen.getByRole("combobox", { name: "Ordenar por" }), {
      target: { value: "price-asc" },
    });
    act(() => vi.advanceTimersByTime(300));

    expect(replace).toHaveBeenCalledWith("/category/hilos?q=rojo&sort=price-asc", {
      scroll: false,
    });
  });

  it("al borrar el texto quita q de la URL", () => {
    render(<CatalogToolbar query="rojo" sort="name" />);

    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    act(() => vi.advanceTimersByTime(300));

    expect(replace).toHaveBeenCalledWith("/category/hilos", { scroll: false });
  });

  it("al enviar el formulario actualiza la URL sin esperar el debounce", () => {
    render(<CatalogToolbar sort="name" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "lana" } });

    fireEvent.submit(screen.getByRole("search"));

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/category/hilos?q=lana", { scroll: false });
    // El envío cancela el debounce pendiente: no se navega dos veces.
    act(() => vi.advanceTimersByTime(500));
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("sigue a la URL cuando la búsqueda se limpia desde afuera", () => {
    const { rerender } = render(<CatalogToolbar query="rojo" sort="name" />);
    expect(screen.getByRole("searchbox")).toHaveValue("rojo");

    rerender(<CatalogToolbar sort="name" />);

    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("no pisa lo que se está escribiendo cuando la URL llega con el texto recortado", () => {
    const { rerender } = render(<CatalogToolbar sort="name" />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "lana " } });

    rerender(<CatalogToolbar query="lana" sort="name" />);

    expect(screen.getByRole("searchbox")).toHaveValue("lana ");
  });
});
