import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminProductFilters from "./AdminProductFilters";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/admin/productos",
}));

const none = { query: undefined, category: undefined, status: undefined, sort: "recent" as const };

beforeEach(() => {
  replace.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("AdminProductFilters (EH-71)", () => {
  it("es un formulario de búsqueda por GET: funciona también sin JavaScript", () => {
    render(<AdminProductFilters {...none} />);
    const form = screen.getByRole("search", { name: "Buscar y filtrar productos" });
    expect(form).toHaveAttribute("method", "get");
    expect(screen.getByLabelText("Buscar por nombre")).toHaveAttribute("name", "q");
    expect(screen.getByLabelText("Categoría")).toHaveAttribute("name", "category");
    expect(screen.getByLabelText("Estado")).toHaveAttribute("name", "status");
    expect(screen.getByLabelText("Ordenar por")).toHaveAttribute("name", "sort");
  });

  it("refleja los filtros que ya están en la URL", () => {
    render(<AdminProductFilters query="lana" category="lanas" status="hidden" sort="stock-asc" />);
    expect(screen.getByLabelText("Buscar por nombre")).toHaveValue("lana");
    expect(screen.getByLabelText("Categoría")).toHaveValue("lanas");
    expect(screen.getByLabelText("Estado")).toHaveValue("hidden");
    expect(screen.getByLabelText("Ordenar por")).toHaveValue("stock-asc");
  });

  it("ofrece todas las categorías, los dos estados y los tres órdenes", () => {
    render(<AdminProductFilters {...none} />);
    const options = (label: string) =>
      Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.text);
    expect(options("Categoría")).toEqual([
      "Todas",
      "Hilos",
      "Tejidos",
      "Cierres",
      "Elásticos",
      "Lanas",
      "Lencería",
      "Tinturas",
    ]);
    expect(options("Estado")).toEqual(["Todos", "Publicados", "Ocultos"]);
    expect(options("Ordenar por")).toEqual(["Más recientes", "Nombre (A-Z)", "Menos stock"]);
  });

  it("al elegir una categoría cambia la URL enseguida y vuelve a la página 1", async () => {
    render(<AdminProductFilters {...none} />);

    await userEvent.selectOptions(screen.getByLabelText("Categoría"), "lanas");

    expect(replace).toHaveBeenCalledWith("/admin/productos?category=lanas", { scroll: false });
  });

  it("al elegir estado u orden conserva los demás filtros", async () => {
    render(<AdminProductFilters {...none} query="lana" category="lanas" />);

    await userEvent.selectOptions(screen.getByLabelText("Estado"), "published");
    expect(replace).toHaveBeenLastCalledWith(
      "/admin/productos?q=lana&category=lanas&status=published",
      { scroll: false },
    );

    await userEvent.selectOptions(screen.getByLabelText("Ordenar por"), "name");
    expect(replace).toHaveBeenLastCalledWith(
      "/admin/productos?q=lana&category=lanas&status=published&sort=name",
      { scroll: false },
    );
  });

  it("al volver a 'Todas' saca el filtro de la URL", async () => {
    render(<AdminProductFilters {...none} category="lanas" />);

    await userEvent.selectOptions(screen.getByLabelText("Categoría"), "");

    expect(replace).toHaveBeenCalledWith("/admin/productos", { scroll: false });
  });

  it("al escribir espera un instante (no navega con cada letra) y después busca", () => {
    vi.useFakeTimers();
    render(<AdminProductFilters {...none} />);

    fireEvent.change(screen.getByLabelText("Buscar por nombre"), { target: { value: "la" } });
    fireEvent.change(screen.getByLabelText("Buscar por nombre"), { target: { value: "lana" } });
    expect(replace).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/admin/productos?q=lana", { scroll: false });
  });

  it("'Buscar' (o Enter) navega enseguida y sin recargar la página", async () => {
    const user = userEvent.setup();
    render(<AdminProductFilters {...none} />);

    await user.type(screen.getByLabelText("Buscar por nombre"), "hilo{Enter}");

    expect(replace).toHaveBeenCalledWith("/admin/productos?q=hilo", { scroll: false });
  });

  it("recorta los espacios de la búsqueda", async () => {
    const user = userEvent.setup();
    render(<AdminProductFilters {...none} />);

    await user.type(screen.getByLabelText("Buscar por nombre"), "  hilo  {Enter}");

    expect(replace).toHaveBeenCalledWith("/admin/productos?q=hilo", { scroll: false });
  });

  it("limita la búsqueda a 100 caracteres", () => {
    render(<AdminProductFilters {...none} />);
    expect(screen.getByLabelText("Buscar por nombre")).toHaveAttribute("maxlength", "100");
  });

  it("'Limpiar filtros' aparece solo con algo para limpiar y conserva el orden", () => {
    const { rerender } = render(<AdminProductFilters {...none} sort="name" />);
    expect(screen.queryByRole("link", { name: "Limpiar filtros" })).not.toBeInTheDocument();

    rerender(<AdminProductFilters {...none} sort="name" query="lana" />);
    expect(screen.getByRole("link", { name: "Limpiar filtros" })).toHaveAttribute(
      "href",
      "/admin/productos?sort=name",
    );
  });

  it("si la URL cambia desde afuera (limpiar), los campos la siguen", () => {
    const { rerender } = render(<AdminProductFilters {...none} query="lana" category="lanas" />);

    rerender(<AdminProductFilters {...none} />);

    expect(screen.getByLabelText("Buscar por nombre")).toHaveValue("");
    expect(screen.getByLabelText("Categoría")).toHaveValue("");
  });
});
