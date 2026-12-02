import "server-only";
import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzlePool } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Falta la variable de entorno DATABASE_URL. Copiá .env.example a .env.local y completala con la connection string de Neon.",
  );
}

/** Cliente por HTTP: consultas simples de una sola sentencia (lecturas del catálogo). */
export const db = drizzleHttp(neon(databaseUrl), { schema });

/**
 * Cliente por WebSocket (`Pool`): el driver HTTP no soporta transacciones interactivas, así que
 * las operaciones transaccionales (crear una orden y descontar stock) usan este.
 * El `Pool` no abre conexiones hasta la primera consulta.
 */
export const dbPool = drizzlePool(new Pool({ connectionString: databaseUrl }), { schema });
