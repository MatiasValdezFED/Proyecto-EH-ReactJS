/**
 * Exportación ÚNICA de la colección `productos` de Firestore a `src/db/seed/products.json`.
 *
 * Se corrió una sola vez; el JSON resultante está commiteado y es la fuente del seed
 * (`npm run db:seed`). Firebase ya no es necesario: el SDK `firebase` NO es una dependencia
 * del proyecto. Para volver a correrlo hay que instalarlo sin guardarlo:
 *
 *   npm install --no-save firebase
 *   npx tsx scripts/export-firestore.ts
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { initializeApp } from "firebase/app";
import { collection, getDocs, getFirestore } from "firebase/firestore";
import { CATEGORY_SLUGS, isCategorySlug } from "../src/lib/categories";

// Configuración pública del proyecto (la misma que está en legacy-vite/src/main.jsx).
const firebaseConfig = {
  apiKey: "AIzaSyAJuP6JHUEpdT_QGAfF4XwMUGOSjvYRqkU",
  authDomain: "entre-hilos-ecommerce.firebaseapp.com",
  projectId: "entre-hilos-ecommerce",
  storageBucket: "entre-hilos-ecommerce.appspot.com",
  messagingSenderId: "738373819077",
  appId: "1:738373819077:web:634d9ff38a4ff7bbe56eac",
};

const OUTPUT_PATH = path.join("src", "db", "seed", "products.json");

/** "Elásticos" → "elasticos": minúsculas y sin acentos. */
function toSlug(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

async function main() {
  const db = getFirestore(initializeApp(firebaseConfig));
  const snapshot = await getDocs(collection(db, "productos"));

  const unknownCategories = new Set<string>();
  const products = snapshot.docs.map((doc) => {
    const data = doc.data();
    const category = toSlug(data.category);
    if (!isCategorySlug(category)) {
      unknownCategories.add(`${JSON.stringify(data.category)} (documento ${doc.id})`);
    }
    return {
      id: doc.id,
      title: data.title,
      description: data.description ?? "",
      priceCents: Math.round(Number(data.price) * 100),
      stock: Number(data.stock),
      imageUrl: data.imagen,
      category,
    };
  });

  if (unknownCategories.size > 0) {
    console.error(
      `Categorías desconocidas (válidas: ${CATEGORY_SLUGS.join(", ")}):\n` +
        [...unknownCategories].map((c) => `  - ${c}`).join("\n"),
    );
    process.exit(1);
  }

  // Orden estable por id para que un re-export genere diffs mínimos.
  products.sort((a, b) => a.id.localeCompare(b.id));

  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, JSON.stringify(products, null, 2) + "\n", "utf8");
  console.log(`Exportados ${products.length} productos a ${OUTPUT_PATH}`);

  const imageHosts = new Set(
    products.map((p) => {
      try {
        return new URL(String(p.imageUrl)).host;
      } catch {
        return `(URL inválida: ${p.imageUrl})`;
      }
    }),
  );
  console.log(`Dominios de imágenes: ${[...imageHosts].join(", ")}`);

  // El SDK mantiene conexiones abiertas; salir explícitamente.
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
