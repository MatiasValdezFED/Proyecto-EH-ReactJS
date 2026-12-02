import { z } from "zod";

/** Nombre y apellido son opcionales: si vienen, se recortan los espacios y se limita el largo. */
const optionalName = z.string().trim().max(80, "Máximo 80 caracteres.").optional();

/**
 * Datos de una orden tal como los envía el cliente. Se usa en el formulario y en la Server Action.
 * No incluye precios ni totales: salen siempre de la base de datos.
 */
export const orderInputSchema = z
  .object({
    firstName: optionalName,
    lastName: optionalName,
    phone: z.string().regex(/^\d{8,15}$/, "El teléfono debe tener entre 8 y 15 dígitos."),
    email: z.string().trim().pipe(z.email("El correo electrónico no es válido.")),
    confirmEmail: z.string().trim(),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          quantity: z.number().int().min(1, "La cantidad mínima es 1."),
        }),
      )
      .min(1, "El carrito está vacío."),
  })
  .refine((order) => order.email === order.confirmEmail, {
    path: ["confirmEmail"],
    message: "Los correos electrónicos no coinciden.",
  });

export type OrderInput = z.infer<typeof orderInputSchema>;
