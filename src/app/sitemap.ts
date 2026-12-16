import type { MetadataRoute } from "next";
import { CATEGORIES } from "@/lib/categories";
import { getProducts } from "@/lib/products";
import { absoluteUrl } from "@/lib/site";

// Lee los productos de la base en cada request: no se toca la base durante el build (lo necesita la CI).
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();

  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/nosotros"), changeFrequency: "monthly" as const, priority: 0.5 },
    { url: absoluteUrl("/privacidad"), changeFrequency: "yearly" as const, priority: 0.3 },
    ...CATEGORIES.map(({ slug }) => ({
      url: absoluteUrl(`/category/${slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map(({ id }) => ({
      url: absoluteUrl(`/item/${id}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
