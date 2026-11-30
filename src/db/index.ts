import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Falta la variable de entorno DATABASE_URL. Copiá .env.example a .env.local y completala con la connection string de Neon.",
  );
}

export const db = drizzle(neon(databaseUrl), { schema });
