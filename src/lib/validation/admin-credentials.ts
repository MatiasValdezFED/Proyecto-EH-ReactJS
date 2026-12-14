import { z } from "zod";

/** Largo mínimo de la contraseña de la administradora (la de Better Auth por defecto es 8). */
export const ADMIN_PASSWORD_MIN_LENGTH = 12;

/** Tope de la librería (`maxPasswordLength`): una contraseña más larga se rechazaría al ingresar. */
export const ADMIN_PASSWORD_MAX_LENGTH = 128;

/**
 * Datos con los que `scripts/create-admin.ts` crea (o resetea) la cuenta de la administradora.
 * Vienen de las variables de entorno `ADMIN_EMAIL`, `ADMIN_PASSWORD` y, opcional, `ADMIN_NAME`.
 */
export const adminCredentialsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("ADMIN_EMAIL no es un email válido.")),
  password: z
    .string()
    .min(
      ADMIN_PASSWORD_MIN_LENGTH,
      `ADMIN_PASSWORD debe tener al menos ${ADMIN_PASSWORD_MIN_LENGTH} caracteres.`,
    )
    .max(
      ADMIN_PASSWORD_MAX_LENGTH,
      `ADMIN_PASSWORD no puede superar los ${ADMIN_PASSWORD_MAX_LENGTH} caracteres.`,
    ),
  name: z.string().trim().min(1).max(100).default("Administradora"),
});

export type AdminCredentials = z.infer<typeof adminCredentialsSchema>;

/** Datos del formulario de ingreso: solo se comprueba que no estén vacíos (el servidor decide el resto). */
export const adminLoginSchema = z.object({
  email: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(ADMIN_PASSWORD_MAX_LENGTH),
});

/**
 * Cambio de contraseña desde `/admin/cuenta` (EH-68). El servidor (Better Auth) vuelve a exigir el
 * largo y comprueba la contraseña actual; esto es la validación del formulario, con textos para la
 * dueña.
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Escribí tu contraseña actual."),
    newPassword: z
      .string()
      .min(
        ADMIN_PASSWORD_MIN_LENGTH,
        `La contraseña nueva debe tener al menos ${ADMIN_PASSWORD_MIN_LENGTH} caracteres.`,
      )
      .max(
        ADMIN_PASSWORD_MAX_LENGTH,
        `La contraseña nueva no puede superar los ${ADMIN_PASSWORD_MAX_LENGTH} caracteres.`,
      ),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "La contraseña nueva tiene que ser distinta de la actual.",
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Las contraseñas no coinciden.",
  });
