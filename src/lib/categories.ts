/** Slugs de categorías. Fuente única: también define el enum `category` de la base de datos. */
export const CATEGORY_SLUGS = [
  "hilos",
  "tejidos",
  "cierres",
  "elasticos",
  "lanas",
  "lenceria",
  "tinturas",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

/** Type guard para validar un parámetro de ruta (string cualquiera) antes de consultar. */
export function isCategorySlug(value: string): value is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(value);
}

export const CATEGORIES: ReadonlyArray<{ slug: CategorySlug; label: string }> = [
  { slug: "hilos", label: "Hilos" },
  { slug: "tejidos", label: "Tejidos" },
  { slug: "cierres", label: "Cierres" },
  { slug: "elasticos", label: "Elásticos" },
  { slug: "lanas", label: "Lanas" },
  { slug: "lenceria", label: "Lencería" },
  { slug: "tinturas", label: "Tinturas" },
];
