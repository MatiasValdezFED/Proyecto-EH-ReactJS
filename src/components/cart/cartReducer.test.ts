import { describe, expect, it } from "vitest";
import {
  cartReducer,
  initialCartState,
  selectQuantity,
  selectTotalCents,
  selectTotalUnits,
  type CartState,
} from "./cartReducer";

const lana = {
  productId: "lana",
  title: "Lana fina 2-7",
  priceCents: 120000,
  imageUrl: "/images/lana.jpg",
  stock: 5,
};

const aguja = {
  productId: "aguja",
  title: "Aguja de tejer",
  priceCents: 45050,
  imageUrl: "/images/aguja.jpg",
  stock: 10,
};

describe("cartReducer", () => {
  it("agrega un producto nuevo con su cantidad", () => {
    const state = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 2 });
    expect(state.items).toEqual([{ ...lana, quantity: 2 }]);
  });

  it("no modifica el estado original", () => {
    cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 2 });
    expect(initialCartState.items).toEqual([]);
  });

  it("suma la cantidad si el producto ya está en el carrito", () => {
    const first = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 2 });
    const second = cartReducer(first, { type: "ADD", item: lana, quantity: 1 });
    expect(second.items).toHaveLength(1);
    expect(selectQuantity(second, "lana")).toBe(3);
  });

  it("recorta al stock cuando la suma lo supera", () => {
    const first = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 4 });
    const second = cartReducer(first, { type: "ADD", item: lana, quantity: 3 });
    expect(selectQuantity(second, "lana")).toBe(5);
  });

  it("recorta al stock si la primera carga ya lo supera", () => {
    const state = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 9 });
    expect(selectQuantity(state, "lana")).toBe(5);
  });

  it("actualiza stock y precio con los datos más recientes del producto", () => {
    const first = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 3 });
    const restocked = { ...lana, stock: 2, priceCents: 130000 };
    const second = cartReducer(first, { type: "ADD", item: restocked, quantity: 1 });
    expect(second.items).toEqual([{ ...restocked, quantity: 2 }]);
  });

  it("ignora cantidades inválidas y productos sin stock", () => {
    expect(cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 0 })).toBe(
      initialCartState,
    );
    expect(cartReducer(initialCartState, { type: "ADD", item: lana, quantity: -1 })).toBe(
      initialCartState,
    );
    expect(cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 1.5 })).toBe(
      initialCartState,
    );
    expect(
      cartReducer(initialCartState, { type: "ADD", item: { ...lana, stock: 0 }, quantity: 1 }),
    ).toBe(initialCartState);
  });

  it("elimina un producto y conserva los demás", () => {
    let state: CartState = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 1 });
    state = cartReducer(state, { type: "ADD", item: aguja, quantity: 2 });
    state = cartReducer(state, { type: "REMOVE", productId: "lana" });
    expect(state.items.map((item) => item.productId)).toEqual(["aguja"]);
  });

  it("eliminar un producto que no está no cambia nada", () => {
    const state = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 1 });
    expect(cartReducer(state, { type: "REMOVE", productId: "otro" }).items).toEqual(state.items);
  });

  it("vacía el carrito", () => {
    let state: CartState = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 1 });
    state = cartReducer(state, { type: "ADD", item: aguja, quantity: 2 });
    expect(cartReducer(state, { type: "CLEAR" }).items).toEqual([]);
  });
});

describe("selectores del carrito", () => {
  it("devuelven 0 con el carrito vacío", () => {
    expect(selectTotalUnits(initialCartState)).toBe(0);
    expect(selectTotalCents(initialCartState)).toBe(0);
    expect(selectQuantity(initialCartState, "lana")).toBe(0);
  });

  it("suman unidades y centavos de todas las líneas", () => {
    let state: CartState = cartReducer(initialCartState, { type: "ADD", item: lana, quantity: 2 });
    state = cartReducer(state, { type: "ADD", item: aguja, quantity: 3 });
    expect(selectTotalUnits(state)).toBe(5);
    expect(selectTotalCents(state)).toBe(2 * 120000 + 3 * 45050);
  });
});
