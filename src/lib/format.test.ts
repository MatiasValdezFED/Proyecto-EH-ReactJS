import { describe, expect, it } from "vitest";
import { formatDate, formatPrice } from "./format";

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

describe("formatDate (EH-71)", () => {
  it("formatea la fecha como se escribe en Argentina: día/mes/año", () => {
    expect(formatDate(new Date("2026-12-14T15:00:00Z"))).toBe("14/12/2026");
  });

  it("usa la hora de Argentina: a las 01:00 UTC todavía es el día anterior", () => {
    expect(formatDate(new Date("2026-12-15T01:00:00Z"))).toBe("14/12/2026");
  });
});
