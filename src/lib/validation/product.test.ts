import { describe, expect, it } from "vitest";
import { CATEGORY_SLUGS } from "@/lib/categories";
import {
  PRICE_FORMAT_MESSAGE,
  PRODUCT_DESCRIPTION_MAX,
  PRODUCT_PRICE_MAX_CENTS,
  PRODUCT_STOCK_MAX,
  PRODUCT_TITLE_MAX,
  parsePriceToCents,
  parseProductInput,
} from "@/lib/validation/product";

describe("parsePriceToCents", () => {
  it.each([
    ["1.234,50", 123450],
    ["1234,50", 123450],
    ["1234.50", 123450],
    ["1234.5", 123450],
    ["1234,5", 123450],
    ["1.234", 123400],
    ["1.234.567,89", 123456789],
    ["1500", 150000],
    ["0,99", 99],
    ["0.99", 99],
    ["$ 2.500", 250000],
    ["  10  ", 1000],
    ["12,00", 1200],
  ])("%s → %i centavos", (input, cents) => {
    expect(parsePriceToCents(input)).toBe(cents);
  });

  it("no pierde centavos por coma flotante", () => {
    // Con `parseFloat(x) * 100` estos dan 1099.9999999999998, 1.005*100 = 100.49999999999999, etc.
    expect(parsePriceToCents("10,99")).toBe(1099);
    expect(parsePriceToCents("1.15")).toBe(115);
    expect(parsePriceToCents("0,29")).toBe(29);
    expect(parsePriceToCents("19.99")).toBe(1999);
    expect(Number.isInteger(parsePriceToCents("4,35"))).toBe(true);
  });

  it.each([
    "",
    "abc",
    "-5",
    "1,234.50", // formato de EE. UU.: ambiguo, se pide reescribir
    "1,2,3",
    "1.2.3",
    "12,345",
    "1.2345",
    "1..234",
    "10,",
    ",50",
    "1e3",
    "NaN",
    "99999999999999999999",
  ])("rechaza %j", (input) => {
    expect(parsePriceToCents(input)).toBeNull();
  });
});

const valid = {
  id: "123e4567-e89b-42d3-a456-426614174000",
  title: "  Lana merino 100 g  ",
  category: "lanas",
  description: "  Suave y abrigada.  ",
  price: "1.234,50",
  stock: "12",
  imageUrl: "",
  published: true,
};

describe("parseProductInput", () => {
  it("convierte el precio a centavos y normaliza el resto", () => {
    expect(parseProductInput(valid)).toEqual({
      ok: true,
      data: {
        id: valid.id,
        title: "Lana merino 100 g",
        category: "lanas",
        description: "Suave y abrigada.",
        priceCents: 123450,
        stock: 12,
        imageUrl: null,
        published: true,
      },
    });
  });

  it("deja la descripción vacía y acepta stock 0 y borrador", () => {
    const result = parseProductInput({ ...valid, description: "", stock: "0", published: false });
    expect(result).toMatchObject({
      ok: true,
      data: { description: "", stock: 0, published: false },
    });
  });

  it("conserva la URL de la imagen si viene", () => {
    const url = "https://abc.public.blob.vercel-storage.com/products/x.png";
    expect(parseProductInput({ ...valid, imageUrl: url })).toMatchObject({
      ok: true,
      data: { imageUrl: url },
    });
  });

  it("acepta todas las categorías y rechaza una que no existe", () => {
    for (const category of CATEGORY_SLUGS) {
      expect(parseProductInput({ ...valid, category }).ok).toBe(true);
    }
    for (const category of ["", "ropa", "LANAS", "__proto__"]) {
      expect(parseProductInput({ ...valid, category })).toEqual({
        ok: false,
        errors: { category: "Elegí una categoría." },
      });
    }
  });

  it("valida el nombre: obligatorio y con máximo", () => {
    expect(parseProductInput({ ...valid, title: "   " })).toMatchObject({
      ok: false,
      errors: { title: "Escribí el nombre del producto." },
    });
    expect(parseProductInput({ ...valid, title: "a".repeat(PRODUCT_TITLE_MAX) }).ok).toBe(true);
    expect(parseProductInput({ ...valid, title: "a".repeat(PRODUCT_TITLE_MAX + 1) }).ok).toBe(
      false,
    );
  });

  it("limita la descripción", () => {
    expect(
      parseProductInput({ ...valid, description: "a".repeat(PRODUCT_DESCRIPTION_MAX) }).ok,
    ).toBe(true);
    expect(
      parseProductInput({ ...valid, description: "a".repeat(PRODUCT_DESCRIPTION_MAX + 1) }).ok,
    ).toBe(false);
  });

  it("valida el precio: mayor a 0, con formato y con tope", () => {
    const priceError = (price: string) => {
      const result = parseProductInput({ ...valid, price });
      return result.ok ? null : result.errors.price;
    };
    expect(priceError("")).toBe("Escribí el precio.");
    expect(priceError("0")).toBe("El precio tiene que ser mayor a 0.");
    expect(priceError("0,00")).toBe("El precio tiene que ser mayor a 0.");
    expect(priceError("mucho")).toBe(PRICE_FORMAT_MESSAGE);
    expect(priceError("-3")).toBe(PRICE_FORMAT_MESSAGE);
    expect(priceError("10.000.000,01")).toBe("El precio es demasiado alto. Revisalo.");
    expect(priceError("10.000.000")).toBeNull();
    expect(PRODUCT_PRICE_MAX_CENTS).toBeLessThan(2 ** 31);
  });

  it("valida el stock: entero, 0 o más y con tope", () => {
    const stockError = (stock: string) => {
      const result = parseProductInput({ ...valid, stock });
      return result.ok ? null : result.errors.stock;
    };
    expect(stockError("")).toBe("Indicá cuántas unidades hay.");
    for (const bad of ["-1", "1,5", "1.5", "doce", "1e2"]) {
      expect(stockError(bad), bad).toBe("El stock tiene que ser un número entero, 0 o más.");
    }
    expect(stockError(String(PRODUCT_STOCK_MAX))).toBeNull();
    expect(stockError(String(PRODUCT_STOCK_MAX + 1))).toMatch(/no puede superar/);
  });

  it("exige un id UUID y un booleano en publicar", () => {
    expect(parseProductInput({ ...valid, id: "uno" })).toMatchObject({
      ok: false,
      errors: { id: expect.any(String) },
    });
    expect(parseProductInput({ ...valid, published: "on" })).toMatchObject({
      ok: false,
      errors: { published: expect.any(String) },
    });
  });

  it("rechaza lo que no es un objeto y reporta un error por campo", () => {
    expect(parseProductInput(null).ok).toBe(false);
    expect(parseProductInput("hola").ok).toBe(false);
    const result = parseProductInput({ ...valid, title: "", price: "x", stock: "" });
    expect(result).toMatchObject({
      ok: false,
      errors: {
        title: expect.any(String),
        price: expect.any(String),
        stock: expect.any(String),
      },
    });
  });
});
