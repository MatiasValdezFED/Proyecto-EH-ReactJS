import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, getSiteUrl } from "./site";

describe("getSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("usa NEXT_PUBLIC_SITE_URL cuando está definida", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://entre-hilos.example.com");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "otro.vercel.app");

    expect(getSiteUrl().origin).toBe("https://entre-hilos.example.com");
  });

  it("sin NEXT_PUBLIC_SITE_URL usa la URL de producción de Vercel (sin protocolo)", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "entre-hilos.vercel.app");

    expect(getSiteUrl().origin).toBe("https://entre-hilos.vercel.app");
  });

  it("si no hay ninguna variable (o está mal escrita) cae a localhost sin romper el build", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "esto no es una url");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");

    expect(getSiteUrl().origin).toBe("http://localhost:3000");
  });
});

describe("absoluteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("arma la URL absoluta de una ruta, con o sin barra final en la base", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://entre-hilos.example.com/");

    expect(absoluteUrl("/category/lanas")).toBe("https://entre-hilos.example.com/category/lanas");
    expect(absoluteUrl("/")).toBe("https://entre-hilos.example.com/");
  });
});
