import { createAuthClient } from "better-auth/react";

/**
 * Cliente de Better Auth para el navegador. Sin `baseURL` usa el mismo origen, así que funciona igual
 * en local, en los Preview Deployments y en producción. El ingreso pasa por `/api/auth` (no por una
 * Server Action) para que valga el límite de intentos por IP y por email.
 */
export const authClient = createAuthClient();
