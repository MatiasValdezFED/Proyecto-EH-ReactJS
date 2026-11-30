/** Slugs de categorías. Fuente única: también define el enum `category` de la base de datos. */
export const CATEGORY_SLUGS = [
  "hilos",
  "tejidos",
  "cierres",
  "elasticos",
  "lanas",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const CATEGORIES: ReadonlyArray<{ slug: CategorySlug; label: string }> = [
  { slug: "hilos", label: "Hilos" },
  { slug: "tejidos", label: "Tejidos" },
  { slug: "cierres", label: "Cierres" },
  { slug: "elasticos", label: "Elásticos" },
  { slug: "lanas", label: "Lanas" },
];
