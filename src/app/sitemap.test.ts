import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import { getProducts } from "@/lib/products";
import sitemap from "./sitemap";

vi.mock("@/lib/products", () => ({ getProducts: vi.fn() }));

describe("sitemap", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://entre-hilos.example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(getProducts).mockReset();
  });

  it("lista la home, las categorías y cada producto con URL absoluta", async () => {
    vi.mocked(getProducts).mockResolvedValue([{ id: "p1" }, { id: "p2" }] as Awaited<
      ReturnType<typeof getProducts>
    >);

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls).toContain("https://entre-hilos.example.com/");
    for (const { slug } of CATEGORIES) {
      expect(urls).toContain(`https://entre-hilos.example.com/category/${slug}`);
    }
    expect(urls).toContain("https://entre-hilos.example.com/nosotros");
    expect(urls).toContain("https://entre-hilos.example.com/privacidad");
    expect(urls).toContain("https://entre-hilos.example.com/item/p1");
    expect(urls).toContain("https://entre-hilos.example.com/item/p2");
    expect(urls).toHaveLength(1 + 1 + 1 + CATEGORIES.length + 2);
  });

  it("no incluye el carrito ni el checkout", async () => {
    vi.mocked(getProducts).mockResolvedValue([]);

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls.some((url) => url.includes("/cart") || url.includes("/checkout"))).toBe(false);
    // La pantalla de ingreso es de servicio: no va al sitemap.
    expect(urls.some((url) => url.includes("/ingresar"))).toBe(false);
  });

  it("no incluye ninguna ruta del panel (EH-67)", async () => {
    vi.mocked(getProducts).mockResolvedValue([{ id: "p1" }] as Awaited<
      ReturnType<typeof getProducts>
    >);

    const urls = (await sitemap()).map((entry) => entry.url);

    expect(urls.filter((url) => url.includes("/admin"))).toEqual([]);
  });
});
