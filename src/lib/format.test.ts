import { describe, expect, it } from "vitest";
import { formatPrice } from "./format";

// Intl separa el símbolo y el monto con un espacio no cortable (U+00A0): se normaliza para comparar.
const normalize = (value: string) => value.replace(/ /g, " ");

describe("formatPrice", () => {
  it("formatea centavos como pesos argentinos", () => {
    expect(normalize(formatPrice(150000))).toBe("$ 1.500,00");
  });

  it("muestra los centavos", () => {
    expect(normalize(formatPrice(32050))).toBe("$ 320,50");
  });

  it("formatea el cero", () => {
    expect(normalize(formatPrice(0))).toBe("$ 0,00");
  });

  it("usa separador de miles", () => {
    expect(normalize(formatPrice(123456789))).toBe("$ 1.234.567,89");
  });
});
