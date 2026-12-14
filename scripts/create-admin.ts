/**
 * Crea la cuenta de la administradora, o le resetea la contraseña si ya existe (EH-65).
 *
 * Es idempotente y sirve de recuperación: no hay "olvidé mi contraseña" por email. Lee los datos de
 * variables de entorno para que la contraseña no quede en el historial ni en el repositorio, y
 * **nunca la imprime**.
 *
 *   ADMIN_EMAIL=<email> ADMIN_PASSWORD=<contraseña> npm run db:create-admin
 *
 * En PowerShell:
 *
 *   $env:ADMIN_EMAIL = "<email>"; $env:ADMIN_PASSWORD = "<contraseña>"; npm.cmd run db:create-admin
 *   Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
 *
 * Usa `DATABASE_URL` de `.env.local`; para producción: `DATABASE_URL=<connection string> ...`.
 * Las variables ya definidas en el entorno tienen prioridad sobre `.env.local`: limpiarlas al terminar.
 */
import { neon } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/neon-http";
import { account, rateLimit, session, user, verification } from "../src/db/schema";
import { upsertAdminAccount } from "../src/lib/admin-account";
import { buildAuthOptions } from "../src/lib/auth-options";
import { checkDatabaseUrl, describeScriptError } from "../src/lib/script-errors";
import { adminCredentialsSchema } from "../src/lib/validation/admin-credentials";

// No pisa variables ya definidas en el entorno.
config({ path: ".env.local", quiet: true });

// Se guardan antes de que `main` saque la contraseña del entorno: sirven para tapar cualquier
// aparición en un mensaje de error.
const SECRETS = [process.env.DATABASE_URL, process.env.ADMIN_PASSWORD];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Falta DATABASE_URL (en .env.local o en el entorno).");
  }
  const databaseUrlProblem = checkDatabaseUrl(databaseUrl);
  if (databaseUrlProblem) throw new Error(databaseUrlProblem);

  const parsed = adminCredentialsSchema.safeParse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    name: process.env.ADMIN_NAME || undefined,
  });
  // Se saca del entorno de este proceso apenas se lee (el del shell lo limpia quien lo corre).
  delete process.env.ADMIN_PASSWORD;
  if (!parsed.success) {
    const messages = parsed.error.issues.map((issue) =>
      issue.path.length === 0 || issue.message.startsWith("ADMIN_")
        ? issue.message
        : `Falta o es inválida la variable ADMIN_${String(issue.path[0]).toUpperCase()}.`,
    );
    throw new Error(`Datos inválidos:\n- ${[...new Set(messages)].join("\n- ")}`);
  }

  const auth = betterAuth(
    buildAuthOptions(
      drizzleAdapter(drizzle(neon(databaseUrl)), {
        provider: "pg",
        schema: { user, session, account, verification, rateLimit },
      }),
    ),
  );

  const result = await upsertAdminAccount(await auth.$context, parsed.data);
  console.log(
    result === "created"
      ? `Cuenta de administradora creada para ${parsed.data.email}.`
      : `Contraseña de ${parsed.data.email} actualizada (y sesiones anteriores cerradas).`,
  );
}

main().catch((error) => {
  // Solo el motivo, sin credenciales: nunca se vuelca el objeto del error ni las variables de entorno.
  console.error(describeScriptError(error, SECRETS));
  process.exit(1);
});
