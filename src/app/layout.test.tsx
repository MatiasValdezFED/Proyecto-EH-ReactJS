import { afterEach, describe, expect, it, vi } from "vitest";

// `layout.tsx` trae el CSS de Bootstrap y componentes de cliente; acá solo importa `metadata`.
vi.mock("bootstrap/dist/css/bootstrap.min.css", () => ({}));
vi.mock("@/styles/tokens.css", () => ({}));
vi.mock("./globals.css", () => ({}));
// next/font solo funciona dentro del compilador de Next: acá devolvemos las variables CSS.
vi.mock("next/font/google", () => ({
  Fraunces: () => ({ variable: "fraunces-var" }),
  Inter: () => ({ variable: "inter-var" }),
}));

describe("metadata del layout (EH-37)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("carga Fraunces e Inter con next/font y las expone como variables en <html>", async () => {
    const { default: RootLayout } = await import("./layout");
    const html = RootLayout({ children: null }) as { props: { className: string; lang: string } };

    expect(html.props.lang).toBe("es");
    expect(html.props.className).toContain("fraunces-var");
    expect(html.props.className).toContain("inter-var");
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
