import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { account, rateLimit, session, user, verification } from "@/db/schema";
import { buildAuthOptions } from "@/lib/auth-options";

/**
 * Instancia de Better Auth (solo servidor). Usa el cliente HTTP de Neon: no se pasa
 * `transaction: true` porque ese driver no soporta transacciones interactivas.
 */
export const auth = betterAuth(
  buildAuthOptions(
    drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification, rateLimit },
    }),
  ),
);
