/**
 * Seed idempotente de la tabla `products` desde `src/db/seed/products.json`.
 *
 * Hace upsert por `id` (`onConflictDoUpdate`), así que se puede correr varias veces sin duplicar.
 * Usa la conexión de `.env.local`; para otra base (p. ej. producción):
 *
 *   DATABASE_URL=<connection string> npm run db:seed
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { config } from "dotenv";
import { count, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { z } from "zod";
import { products } from "../src/db/schema";
import { CATEGORY_SLUGS } from "../src/lib/categories";

// No pisa variables ya definidas en el entorno (`DATABASE_URL=<prod> npm run db:seed`).
config({ path: ".env.local", quiet: true });

const seedProductSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  priceCents: z.number().int().nonnegative(),
  stock: z.number().int().nonnegative(),
  imageUrl: z.string().min(1),
  category: z.enum(CATEGORY_SLUGS),
});

const seedSchema = z
  .array(seedProductSchema)
  .min(1)
  .refine((items) => new Set(items.map((p) => p.id)).size === items.length, {
    message: "Hay ids duplicados en products.json",
  });

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Falta DATABASE_URL (en .env.local o en el entorno).");
  }

  const raw = await readFile(path.join("src", "db", "seed", "products.json"), "utf8");
  const items = seedSchema.parse(JSON.parse(raw));

  const db = drizzle(neon(databaseUrl));

  await db
    .insert(products)
    .values(items)
    .onConflictDoUpdate({
      target: products.id,
      // `excluded` = la fila que se intentó insertar. `createdAt` se conserva, y `published` no se
      // toca a propósito: si la dueña ocultó un producto, volver a correr el seed no lo republica.
      set: {
        title: sql`excluded.title`,
        description: sql`excluded.description`,
        priceCents: sql`excluded.price_cents`,
        stock: sql`excluded.stock`,
        imageUrl: sql`excluded.image_url`,
        category: sql`excluded.category`,
      },
    });

  const [{ total }] = await db.select({ total: count() }).from(products);
  console.log(`Seed OK: ${items.length} productos en el JSON, ${total} filas en products.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
