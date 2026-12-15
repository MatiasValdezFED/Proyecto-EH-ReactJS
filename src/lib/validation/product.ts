import { z } from "zod";
import { CATEGORY_SLUGS } from "@/lib/categories";

/** Límites del formulario de alta de producto (EH-72). Los comparten el cliente y el servidor. */
export const PRODUCT_TITLE_MAX = 120;
export const PRODUCT_DESCRIPTION_MAX = 1000;
export const PRODUCT_STOCK_MAX = 100_000;
/** Precio máximo: $ 10.000.000, bien por debajo del tope de la columna `integer` (≈ $ 21 millones). */
export const PRODUCT_PRICE_MAX_CENTS = 1_000_000_000;

export const PRICE_FORMAT_MESSAGE = "Escribí el precio con números, por ejemplo 1.234,50.";

/**
 * Convierte un precio en pesos escrito por una persona a **centavos enteros**, sin pasar por
 * números de coma flotante (`1234.5 * 100` no es exacto). Devuelve `null` si no se entiende.
 *
 * Reglas (convención argentina, pero tolera el punto decimal):
 * - Con coma, la coma separa los centavos y los puntos son de miles: `1.234,50` → 123450.
 * - Sin coma, un punto seguido de 1 o 2 dígitos son centavos (`1234.5` → 123450) y un punto seguido
 *   de grupos de 3 dígitos es de miles (`1.234` → 123400).
 * - Se aceptan el signo `$` y los espacios; hasta 2 decimales.
 */
export function parsePriceToCents(input: string): number | null {
  const text = input.replace(/[\s$]/g, "");
  const thousands = String.raw`\d{1,3}(?:\.\d{3})+`;

  let whole: string;
  let decimals = "";
  let match: RegExpMatchArray | null;
  if ((match = text.match(new RegExp(`^(${thousands}|\\d+),(\\d{1,2})$`)))) {
    [, whole, decimals] = match;
  } else if ((match = text.match(new RegExp(`^(${thousands}|\\d+)$`)))) {
    whole = match[1];
  } else if ((match = text.match(/^(\d+)\.(\d{1,2})$/))) {
    [, whole, decimals] = match;
  } else {
    return null;
  }

  whole = whole.replaceAll(".", "");
  // Más de 10 dígitos ya supera cualquier tope, y evita perder precisión al convertir.
  if (whole.length > 10) return null;
  return Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
}

const priceField = z
  .string()
  .trim()
  .min(1, "Escribí el precio.")
  .transform((value, ctx) => {
    const cents = parsePriceToCents(value);
    if (cents === null) {
      ctx.addIssue({ code: "custom", message: PRICE_FORMAT_MESSAGE });
      return z.NEVER;
    }
    if (cents <= 0) {
      ctx.addIssue({ code: "custom", message: "El precio tiene que ser mayor a 0." });
      return z.NEVER;
    }
    if (cents > PRODUCT_PRICE_MAX_CENTS) {
      ctx.addIssue({ code: "custom", message: "El precio es demasiado alto. Revisalo." });
      return z.NEVER;
    }
    return cents;
  });

const stockField = z
  .string()
  .trim()
  .min(1, "Indicá cuántas unidades hay.")
  .regex(/^\d+$/, "El stock tiene que ser un número entero, 0 o más.")
  .transform(Number)
  .pipe(z.number().max(PRODUCT_STOCK_MAX, `El stock no puede superar ${PRODUCT_STOCK_MAX}.`));

/**
 * Datos del formulario tal como los escribe la persona (todo texto) y como los recibe la Server
 * Action. En la salida, `price` ya son **centavos** y `stock` un entero.
 */
export const productFormSchema = z.object({
  /** Identificador generado en el formulario: hace idempotente un doble envío. */
  id: z.uuid("Recargá la página e intentá de nuevo."),
  title: z
    .string()
    .trim()
    .min(1, "Escribí el nombre del producto.")
    .max(PRODUCT_TITLE_MAX, `El nombre puede tener hasta ${PRODUCT_TITLE_MAX} caracteres.`),
  category: z.enum(CATEGORY_SLUGS, { error: "Elegí una categoría." }),
  description: z
    .string()
    .trim()
    .max(
      PRODUCT_DESCRIPTION_MAX,
      `La descripción puede tener hasta ${PRODUCT_DESCRIPTION_MAX} caracteres.`,
    ),
  price: priceField,
  stock: stockField,
  /** URL de la foto ya subida, o vacío si no hay. La Server Action la verifica antes de usarla. */
  imageUrl: z.string().trim().max(500),
  published: z.boolean(),
});

export type ProductFormField = keyof z.input<typeof productFormSchema>;
export type ProductFormValues = z.input<typeof productFormSchema>;

/** Producto listo para guardar: precio en centavos y sin foto como `null`. */
export type ProductInput = {
  id: string;
  title: string;
  category: (typeof CATEGORY_SLUGS)[number];
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
  published: boolean;
};

export type ProductFieldErrors = Partial<Record<ProductFormField, string>>;

export type ParsedProduct =
  { ok: true; data: ProductInput } | { ok: false; errors: ProductFieldErrors };

/** Valida los datos del formulario; con error devuelve un mensaje (el primero) por campo. */
export function parseProductInput(input: unknown): ParsedProduct {
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) {
    const errors: ProductFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ProductFormField | undefined;
      if (field) errors[field] ??= issue.message;
    }
    return { ok: false, errors };
  }
  const { price, imageUrl, ...rest } = parsed.data;
  return { ok: true, data: { ...rest, priceCents: price, imageUrl: imageUrl || null } };
}
