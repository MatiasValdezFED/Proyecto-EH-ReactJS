import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ItemCount from "./ItemCount";

const less = () => screen.getByRole("button", { name: "Quitar una unidad" });
const more = () => screen.getByRole("button", { name: "Agregar una unidad" });
const add = () => screen.getByRole("button", { name: "Agregar al carrito" });

describe("ItemCount", () => {
  it("arranca en 1 y no baja de 1", async () => {
    const user = userEvent.setup();
    render(<ItemCount stock={5} onAdd={() => {}} />);

    expect(screen.getByText("1")).toBeInTheDocument();
    expect(less()).toBeDisabled();

    await user.click(less());
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("no supera el stock", async () => {
    const user = userEvent.setup();
    render(<ItemCount stock={3} onAdd={() => {}} />);

    await user.click(more());
    await user.click(more());
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(more()).toBeDisabled();

    await user.click(more());
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("permite subir y bajar dentro del rango", async () => {
    const user = userEvent.setup();
    render(<ItemCount stock={5} onAdd={() => {}} />);

    await user.click(more());
    await user.click(more());
    await user.click(less());
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("llama a onAdd con la cantidad elegida", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<ItemCount stock={5} onAdd={onAdd} />);

    await user.click(more());
    await user.click(add());
    expect(onAdd).toHaveBeenCalledExactlyOnceWith(2);
  });

  it("sin stock muestra el aviso y deshabilita todo", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<ItemCount stock={0} onAdd={onAdd} />);

    expect(screen.getByText("Sin stock")).toBeInTheDocument();
    expect(add()).toBeDisabled();
    expect(more()).toBeDisabled();
    expect(less()).toBeDisabled();

    await user.click(add());
    expect(onAdd).not.toHaveBeenCalled();
  });
});

describe("ItemCount (EH-52)", () => {
  it("avisa a quien lo usa cada vez que cambia la cantidad", async () => {
    const user = userEvent.setup();
    const onQuantityChange = vi.fn();
    render(<ItemCount stock={5} onAdd={() => {}} onQuantityChange={onQuantityChange} />);

    await user.click(more());
    await user.click(more());
    await user.click(less());

    expect(onQuantityChange.mock.calls.map(([quantity]) => quantity)).toEqual([2, 3, 2]);
  });

  it("con added confirma en el botón y lo anuncia a los lectores de pantalla", () => {
    render(<ItemCount stock={5} onAdd={() => {}} added />);

    expect(screen.getByRole("button", { name: "¡Agregado!" })).toHaveAttribute(
      "data-added",
      "true",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Producto agregado al carrito");
  });

  it("sin added el botón dice 'Agregar al carrito' y no anuncia nada", () => {
    render(<ItemCount stock={5} onAdd={() => {}} />);

    expect(add()).not.toHaveAttribute("data-added");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("el aviso 'Sin stock' se puede apagar (el detalle ya tiene su indicador)", () => {
    render(<ItemCount stock={0} onAdd={() => {}} showSoldOutNotice={false} />);

    expect(screen.queryByText("Sin stock")).toBeNull();
    expect(add()).toBeDisabled();
  });
});
