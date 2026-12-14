import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "./robots";

describe("robots", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("permite todo salvo /checkout, /cart y /admin, y apunta al sitemap", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://entre-hilos.example.com");

    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: ["/checkout", "/cart", "/admin"] },
      sitemap: "https://entre-hilos.example.com/sitemap.xml",
    });
  });
});
