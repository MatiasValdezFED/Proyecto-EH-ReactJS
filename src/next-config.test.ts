import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("next.config: encabezados (EH-67, EH-77)", () => {
  it("/admin/** lleva noindex y no-store en cualquier respuesta", async () => {
    const rules = await nextConfig.headers!();
    const admin = rules.find((rule) => rule.source === "/admin/:path*");

    expect(admin?.headers).toEqual(
      expect.arrayContaining([
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Cache-Control", value: "no-store" },
      ]),
    );
  });

  it("no pone noindex ni no-store al resto del sitio", async () => {
    const rules = await nextConfig.headers!();
    const others = rules.filter((rule) => !rule.source.startsWith("/admin"));
    const keys = others.flatMap((rule) => rule.headers.map((header) => header.key));
    expect(keys).not.toContain("X-Robots-Tag");
    expect(keys).not.toContain("Cache-Control");
  });

  it("todo el sitio lleva los encabezados de seguridad (EH-77)", async () => {
    const rules = await nextConfig.headers!();
    const everything = rules.find((rule) => rule.source === "/:path*");
    const keys = everything?.headers.map((header) => header.key) ?? [];

    expect(keys).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
