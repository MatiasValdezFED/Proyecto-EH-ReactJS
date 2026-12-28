import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "./security-headers";

const header = (headers: ReturnType<typeof buildSecurityHeaders>, key: string) =>
  headers.find((item) => item.key === key)?.value;
const directive = (csp: string, name: string) =>
  csp
    .split("; ")
    .find((part) => part.startsWith(`${name} `))
    ?.slice(name.length + 1);

describe("encabezados de seguridad (EH-77)", () => {
  const production = buildSecurityHeaders();

  it("manda todos los encabezados esperados en producción", () => {
    expect(production.map((item) => item.key).sort()).toEqual(
      [
        "Content-Security-Policy",
        "Permissions-Policy",
        "Referrer-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "X-Frame-Options",
      ].sort(),
    );
    expect(header(production, "X-Content-Type-Options")).toBe("nosniff");
    expect(header(production, "X-Frame-Options")).toBe("DENY");
    expect(header(production, "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(header(production, "Strict-Transport-Security")).toMatch(/max-age=\d{8,}/);
  });

  it("nadie puede enmarcar el sitio, ni usar <object>, <base> o formularios hacia afuera", () => {
    const csp = header(production, "Content-Security-Policy")!;
    expect(directive(csp, "frame-ancestors")).toBe("'none'");
    expect(directive(csp, "object-src")).toBe("'none'");
    expect(directive(csp, "base-uri")).toBe("'self'");
    expect(directive(csp, "form-action")).toBe("'self'");
    expect(directive(csp, "default-src")).toBe("'self'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("deja pasar lo que la tienda usa: fotos de Blob, avatar de Google, subida y mapa", () => {
    const csp = header(production, "Content-Security-Policy")!;
    expect(directive(csp, "img-src")).toContain("https://*.public.blob.vercel-storage.com");
    expect(directive(csp, "img-src")).toContain("https://lh3.googleusercontent.com");
    expect(directive(csp, "img-src")).toContain("blob:"); // vista previa de la foto elegida
    expect(directive(csp, "connect-src")).toContain("https://vercel.com");
    expect(directive(csp, "frame-src")).toBe("https://www.google.com");
  });

  it("no habilita eval en producción ni comodines de red", () => {
    const csp = header(production, "Content-Security-Policy")!;
    expect(csp).not.toContain("unsafe-eval");
    // Ningún origen `*` suelto ni `http:` / `https:` genéricos.
    expect(csp).not.toMatch(/(^|[ ;])\*([ ;]|$)/);
    expect(csp).not.toMatch(/ https?:( |;|$)/);
  });

  it("en desarrollo permite eval y WebSocket, y no manda HSTS ni upgrade-insecure-requests", () => {
    const dev = buildSecurityHeaders({ isDev: true });
    const csp = header(dev, "Content-Security-Policy")!;
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(directive(csp, "connect-src")).toContain("ws:");
    expect(csp).not.toContain("upgrade-insecure-requests");
    expect(header(dev, "Strict-Transport-Security")).toBeUndefined();
  });

  it("solo los Preview Deployments suman los orígenes de la barra de Vercel", () => {
    expect(buildContentSecurityPolicy()).not.toContain("vercel.live");
    const preview = buildContentSecurityPolicy({ isPreview: true });
    expect(directive(preview, "script-src")).toContain("https://vercel.live");
    expect(directive(preview, "frame-src")).toContain("https://vercel.live");
  });

  it("no autoriza cámara, micrófono ni ubicación", () => {
    const policy = header(production, "Permissions-Policy")!;
    for (const feature of ["camera", "microphone", "geolocation", "payment"]) {
      expect(policy).toContain(`${feature}=()`);
    }
  });
});
