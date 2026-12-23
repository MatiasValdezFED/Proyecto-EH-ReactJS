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

/** Campos que comparten el alta y la edición. */
const productFields = {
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
};

/**
 * Datos del formulario de alta tal como los escribe la persona (todo texto) y como los recibe la
 * Server Action. En la salida, `price` ya son **centavos** y `stock` un entero.
 */
export const productFormSchema = z.object({
  /** Identificador generado en el formulario: hace idempotente un doble envío. */
  id: z.uuid("Recargá la página e intentá de nuevo."),
  ...productFields,
});

/**
 * Datos del formulario de edición (EH-73). El `id` es el del producto existente: puede ser un id de
 * Firestore (no UUID). `originalStock` es el stock con el que se abrió el formulario: sirve para no
 * pisar el stock si no se tocó (ver `updateProduct`).
 */
export const productUpdateSchema = z.object({
  id: z.string().trim().min(1, "Falta el producto.").max(100, "El producto no es válido."),
  ...productFields,
  originalStock: stockField,
});

export type ProductFormField = keyof z.input<typeof productUpdateSchema>;
export type ProductFormValues = z.input<typeof productFormSchema>;
export type ProductUpdateValues = z.input<typeof productUpdateSchema>;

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

export type ProductUpdateInput = ProductInput & { originalStock: number };

export type ProductFieldErrors = Partial<Record<ProductFormField, string>>;

export type ParsedProduct =
  { ok: true; data: ProductInput } | { ok: false; errors: ProductFieldErrors };

export type ParsedProductUpdate =
  { ok: true; data: ProductUpdateInput } | { ok: false; errors: ProductFieldErrors };

/** Un mensaje (el primero) por campo, a partir de los problemas de Zod. */
function firstErrorPerField(issues: readonly z.core.$ZodIssue[]): ProductFieldErrors {
  const errors: ProductFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0] as ProductFormField | undefined;
    if (field) errors[field] ??= issue.message;
  }
  return errors;
}

/** Valida los datos del formulario de alta; con error devuelve un mensaje (el primero) por campo. */
export function parseProductInput(input: unknown): ParsedProduct {
  const parsed = productFormSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: firstErrorPerField(parsed.error.issues) };
  const { price, imageUrl, ...rest } = parsed.data;
  return { ok: true, data: { ...rest, priceCents: price, imageUrl: imageUrl || null } };
}

/** Igual que `parseProductInput`, para el formulario de edición. */
export function parseProductUpdate(input: unknown): ParsedProductUpdate {
  const parsed = productUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, errors: firstErrorPerField(parsed.error.issues) };
  const { price, imageUrl, ...rest } = parsed.data;
  return { ok: true, data: { ...rest, priceCents: price, imageUrl: imageUrl || null } };
}

/**
 * Centavos → texto para precargar el campo de precio al editar: `123450` → `"1234,50"` y
 * `150000` → `"1500"`. Es la inversa de `parsePriceToCents` (sin separador de miles).
 */
export function centsToPriceInput(cents: number): string {
  const whole = Math.floor(cents / 100);
  const decimals = cents % 100;
  return decimals === 0 ? String(whole) : `${whole},${String(decimals).padStart(2, "0")}`;
}

/**
 * Ajuste rápido de stock desde la lista (EH-73): sumar o restar unidades (`delta`) o fijar un valor
 * (`value`). El tope del `delta` evita un ajuste absurdo por un error de tipeo.
 */
export const STOCK_DELTA_MAX = 1000;

export const stockAdjustSchema = z.object({
  id: z.string().trim().min(1).max(100),
  change: z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("delta"),
      delta: z
        .number()
        .int()
        .min(-STOCK_DELTA_MAX)
        .max(STOCK_DELTA_MAX)
        .refine((delta) => delta !== 0),
    }),
    z.object({
      kind: z.literal("set"),
      value: z.number().int().min(0).max(PRODUCT_STOCK_MAX),
    }),
  ]),
});

export type StockAdjustInput = z.infer<typeof stockAdjustSchema>;

/** Mostrar u ocultar un producto de la tienda (EH-74). */
export const publishedChangeSchema = z.object({
  id: z.string().trim().min(1).max(100),
  published: z.boolean(),
});

/** Eliminar un producto (EH-74). */
export const productIdSchema = z.object({
  id: z.string().trim().min(1).max(100),
});
