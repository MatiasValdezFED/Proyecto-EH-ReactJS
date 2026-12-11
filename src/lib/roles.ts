/** Roles de usuario. Fuente única: también define el enum `user_role` de la base de datos. */
export const USER_ROLES = ["customer", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** Rol que reciben todos los usuarios nuevos (quien ingresa con Google nunca es admin). */
export const DEFAULT_USER_ROLE: UserRole = "customer";

/** Type guard para validar un rol que viene de afuera (sesión, base, parámetro). */
export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && (USER_ROLES as readonly string[]).includes(value);
}

/** `true` solo para el rol admin; cualquier otro valor (incluido `null` o `undefined`) es `false`. */
export function isAdminRole(value: unknown): value is "admin" {
  return value === "admin";
}
