import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AdminProductRow } from "@/lib/admin-products";
import AdminProductList from "./AdminProductList";

const base: AdminProductRow = {
  id: "a",
  title: "Lana merino",
  priceCents: 150000,
  stock: 20,
  imageUrl: "/images/products/lanas.svg",
  category: "lanas",
  published: true,
  createdAt: new Date("2026-12-14T15:00:00Z"),
  updatedAt: new Date("2026-12-14T15:00:00Z"),
};
const products: AdminProductRow[] = [
  base,
  { ...base, id: "b", title: "Hilo de coser", category: "hilos", stock: 0, published: false },
  { ...base, id: "c", title: "Cierre 20 cm", category: "cierres", stock: 3 },
];

// La tabla y las tarjetas tienen el mismo contenido: cada una se prueba por su rol.
const table = () => screen.getByRole("table", { name: "Productos cargados" });
const cards = () => screen.getByRole("list", { name: "Productos cargados" });
const rowOf = (name: string) => within(table()).getByRole("row", { name: new RegExp(name) });

describe("AdminProductList (EH-71)", () => {
  it("la tabla tiene una columna por dato: imagen, nombre, categoría, precio, stock, estado y fecha", () => {
    render(<AdminProductList products={products} />);
    const headers = within(table())
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toEqual([
      "Imagen",
      "Producto",
      "Categoría",
      "Precio",
      "Stock",
      "Estado",
      "Cargado",
    ]);
  });

  it("cada fila muestra el nombre, la categoría, el precio formateado, el stock y la fecha", () => {
    render(<AdminProductList products={products} />);
    const row = rowOf("Lana merino");
    expect(within(row).getByRole("rowheader")).toHaveTextContent("Lana merino");
    expect(row).toHaveTextContent("Lanas");
    expect(row.textContent).toMatch(/\$\s?1\.500,00/);
    expect(within(row).getByText("20")).toBeVisible();
    expect(row).toHaveTextContent("14/12/2026");
  });

  it("muestra una miniatura decorativa (alt vacío) por producto en la tabla", () => {
    const { container } = render(<AdminProductList products={products} />);
    const images = container.querySelectorAll("table img");
    expect(images).toHaveLength(3);
    for (const image of images) expect(image).toHaveAttribute("alt", "");
  });

  it("distingue publicados de ocultos", () => {
    render(<AdminProductList products={products} />);
    expect(within(rowOf("Lana merino")).getByText("Publicado")).toBeVisible();
    expect(within(rowOf("Hilo de coser")).getByText("Oculto")).toBeVisible();
    expect(rowOf("Hilo de coser")).toHaveAttribute("data-hidden", "true");
  });

  it("marca 'Agotado' y 'Stock bajo' solo donde corresponde", () => {
    render(<AdminProductList products={products} />);
    expect(within(rowOf("Hilo de coser")).getByText("Agotado")).toBeVisible();
    expect(within(rowOf("Cierre 20 cm")).getByText("Stock bajo")).toBeVisible();
    const ok = rowOf("Lana merino");
    expect(within(ok).queryByText("Agotado")).not.toBeInTheDocument();
    expect(within(ok).queryByText("Stock bajo")).not.toBeInTheDocument();
  });

  it("las tarjetas del celular traen los mismos datos y las mismas etiquetas", () => {
    render(<AdminProductList products={products} />);
    const items = within(cards()).getAllByRole("listitem");
    expect(items).toHaveLength(3);

    const out = items[1];
    expect(out).toHaveTextContent("Hilo de coser");
    expect(out).toHaveTextContent("Hilos");
    expect(out).toHaveTextContent("Agotado");
    expect(out).toHaveTextContent("Oculto");
    expect(out).toHaveAttribute("data-hidden", "true");

    expect(items[0].textContent).toMatch(/\$\s?1\.500,00/);
    expect(items[2]).toHaveTextContent("Stock bajo");
    expect(items[2]).toHaveTextContent("Stock: 3");
  });

  it("no enlaza a la edición todavía (EH-73): no hay enlaces que lleven a páginas inexistentes", () => {
    render(<AdminProductList products={products} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
