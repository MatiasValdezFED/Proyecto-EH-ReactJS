import { describe, expect, it } from "vitest";
import { orderInputSchema } from "./order";

const validOrder = {
  firstName: "Ana",
  lastName: "García",
  phone: "1155551234",
  email: "ana@example.com",
  confirmEmail: "ana@example.com",
  items: [{ productId: "abc123", quantity: 2 }],
};

function fieldErrors(input: unknown) {
  const result = orderInputSchema.safeParse(input);
  if (result.success) throw new Error("Se esperaba que la validación fallara");
  return Object.keys(result.error.flatten().fieldErrors);
}

describe("orderInputSchema", () => {
  it("acepta una orden válida", () => {
    expect(orderInputSchema.safeParse(validOrder).success).toBe(true);
  });

  it("acepta una orden sin nombre ni apellido y recorta los espacios", () => {
    const { firstName, lastName, ...withoutNames } = validOrder;
    expect(firstName && lastName).toBeTruthy();
    expect(orderInputSchema.safeParse(withoutNames).success).toBe(true);

    const trimmed = orderInputSchema.parse({ ...validOrder, firstName: "  Ana  " });
    expect(trimmed.firstName).toBe("Ana");
  });

  it("rechaza un teléfono con letras", () => {
    expect(fieldErrors({ ...validOrder, phone: "11-5555-abcd" })).toEqual(["phone"]);
  });

  it("rechaza un teléfono demasiado corto o demasiado largo", () => {
    expect(fieldErrors({ ...validOrder, phone: "1234567" })).toEqual(["phone"]);
    expect(fieldErrors({ ...validOrder, phone: "1234567890123456" })).toEqual(["phone"]);
  });

  it("rechaza emails distintos y marca el error en confirmEmail", () => {
    expect(fieldErrors({ ...validOrder, confirmEmail: "otra@example.com" })).toEqual([
      "confirmEmail",
    ]);
  });

  it("rechaza un email inválido", () => {
    expect(
      fieldErrors({ ...validOrder, email: "no-es-un-email", confirmEmail: "no-es-un-email" }),
    ).toEqual(["email"]);
  });

  it("rechaza un carrito vacío", () => {
    expect(fieldErrors({ ...validOrder, items: [] })).toEqual(["items"]);
  });

  it("rechaza cantidades menores a 1 o no enteras", () => {
    expect(fieldErrors({ ...validOrder, items: [{ productId: "abc123", quantity: 0 }] })).toEqual([
      "items",
    ]);
    expect(fieldErrors({ ...validOrder, items: [{ productId: "abc123", quantity: 1.5 }] })).toEqual(
      ["items"],
    );
  });

  it("rechaza nombres de más de 80 caracteres", () => {
    expect(fieldErrors({ ...validOrder, firstName: "a".repeat(81) })).toEqual(["firstName"]);
  });
});
