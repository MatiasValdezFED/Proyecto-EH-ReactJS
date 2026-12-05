import { afterEach, describe, expect, it, vi } from "vitest";

// `layout.tsx` trae el CSS de Bootstrap y componentes de cliente; acá solo importa `metadata`.
vi.mock("bootstrap/dist/css/bootstrap.min.css", () => ({}));
vi.mock("./globals.css", () => ({}));

describe("metadata del layout (EH-37)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("define el título por defecto y la plantilla para las demás páginas", async () => {
    const { metadata } = await import("./layout");

    expect(metadata.title).toEqual({
      default: "Entre Hilos Mercería",
      template: "%s | Entre Hilos",
    });
    expect(metadata.description).toBeTruthy();
  });

  it("declara Open Graph en español de Argentina y tipo website", async () => {
    const { metadata } = await import("./layout");

    expect(metadata.openGraph).toMatchObject({ type: "website", locale: "es_AR" });
  });

  it("toma metadataBase de NEXT_PUBLIC_SITE_URL", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://entre-hilos.example.com");
    vi.resetModules();
    const { metadata } = await import("./layout");

    expect(new URL(String(metadata.metadataBase)).origin).toBe("https://entre-hilos.example.com");
  });
});
