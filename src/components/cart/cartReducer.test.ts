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

// Regresión de EH-29: antes, agregar un producto que ya estaba en el carrito se ignoraba.
describe("agregar un producto que ya está en el carrito (EH-29)", () => {
  const conStock10 = { ...lana, stock: 10 };
  const cartWith = (quantity: number): CartState =>
    cartReducer(initialCartState, { type: "ADD", item: conStock10, quantity });

  it("2 + 3 con stock 10 suma 5", () => {
    const state = cartReducer(cartWith(2), { type: "ADD", item: conStock10, quantity: 3 });
    expect(selectQuantity(state, "lana")).toBe(5);
  });

  it("8 + 5 con stock 10 se recorta a 10", () => {
    const state = cartReducer(cartWith(8), { type: "ADD", item: conStock10, quantity: 5 });
    expect(selectQuantity(state, "lana")).toBe(10);
  });

  it("10 + 1 con stock 10 sigue en 10", () => {
    const state = cartReducer(cartWith(10), { type: "ADD", item: conStock10, quantity: 1 });
    expect(selectQuantity(state, "lana")).toBe(10);
    expect(selectTotalUnits(state)).toBe(10);
  });
});

describe("SET_QUANTITY (EH-34)", () => {
  const withLana = (quantity: number): CartState =>
    cartReducer(initialCartState, { type: "ADD", item: lana, quantity });

  it("fija la cantidad dentro del rango", () => {
    const state = cartReducer(withLana(1), {
      type: "SET_QUANTITY",
      productId: "lana",
      quantity: 4,
    });
    expect(selectQuantity(state, "lana")).toBe(4);
    const down = cartReducer(state, { type: "SET_QUANTITY", productId: "lana", quantity: 2 });
    expect(selectQuantity(down, "lana")).toBe(2);
  });

  it("recorta al stock cuando la cantidad lo supera", () => {
    const state = cartReducer(withLana(1), {
      type: "SET_QUANTITY",
      productId: "lana",
      quantity: 99,
    });
    expect(selectQuantity(state, "lana")).toBe(5);
  });

  it("con 0 o menos elimina el producto y conserva los demás", () => {
    let state = cartReducer(withLana(2), { type: "ADD", item: aguja, quantity: 1 });
    state = cartReducer(state, { type: "SET_QUANTITY", productId: "lana", quantity: 0 });
    expect(state.items.map((item) => item.productId)).toEqual(["aguja"]);

    state = cartReducer(state, { type: "SET_QUANTITY", productId: "aguja", quantity: -3 });
    expect(state.items).toEqual([]);
  });

  it("no toca el precio ni el stock del producto", () => {
    const state = cartReducer(withLana(1), {
      type: "SET_QUANTITY",
      productId: "lana",
      quantity: 3,
    });
    expect(state.items).toEqual([{ ...lana, quantity: 3 }]);
  });

  it("ignora un producto que no está y cantidades que no son enteros", () => {
    const state = withLana(2);
    expect(cartReducer(state, { type: "SET_QUANTITY", productId: "otro", quantity: 3 })).toBe(
      state,
    );
    expect(cartReducer(state, { type: "SET_QUANTITY", productId: "lana", quantity: 1.5 })).toBe(
      state,
    );
    expect(cartReducer(state, { type: "SET_QUANTITY", productId: "lana", quantity: NaN })).toBe(
      state,
    );
  });

  it("devuelve el mismo estado si la cantidad no cambia", () => {
    const state = withLana(2);
    expect(cartReducer(state, { type: "SET_QUANTITY", productId: "lana", quantity: 2 })).toBe(
      state,
    );
  });

  it("conserva el flag hydrated", () => {
    const hydrated = cartReducer(initialCartState, {
      type: "HYDRATE",
      items: [{ ...lana, quantity: 1 }],
    });
    const state = cartReducer(hydrated, { type: "SET_QUANTITY", productId: "lana", quantity: 3 });
    expect(state.hydrated).toBe(true);
  });
});

describe("HYDRATE (EH-28)", () => {
  it("reemplaza el carrito por el guardado y lo marca como hidratado", () => {
    const state = cartReducer(initialCartState, {
      type: "HYDRATE",
      items: [{ ...lana, quantity: 2 }],
    });
    expect(state).toEqual({ items: [{ ...lana, quantity: 2 }], hydrated: true, changes: [] });
  });

  it("con una lista vacía deja el carrito vacío pero hidratado", () => {
    const state = cartReducer(initialCartState, { type: "HYDRATE", items: [] });
    expect(state).toEqual({ items: [], hydrated: true, changes: [] });
  });

  it("descarta lo que hubiera antes de hidratar", () => {
    const withItem = cartReducer(initialCartState, { type: "ADD", item: aguja, quantity: 1 });
    const state = cartReducer(withItem, { type: "HYDRATE", items: [{ ...lana, quantity: 1 }] });
    expect(state.items.map((item) => item.productId)).toEqual(["lana"]);
  });

  it("las demás acciones conservan el flag hydrated", () => {
    let state = cartReducer(initialCartState, { type: "HYDRATE", items: [] });
    state = cartReducer(state, { type: "ADD", item: lana, quantity: 1 });
    expect(state.hydrated).toBe(true);
    state = cartReducer(state, { type: "REMOVE", productId: "lana" });
    expect(state.hydrated).toBe(true);
    state = cartReducer(state, { type: "CLEAR" });
    expect(state.hydrated).toBe(true);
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
