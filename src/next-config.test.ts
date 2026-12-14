import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("next.config: encabezados del panel (EH-67)", () => {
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

  it("no pone esos encabezados al resto del sitio", async () => {
    const rules = await nextConfig.headers!();
    expect(rules.every((rule) => rule.source.startsWith("/admin"))).toBe(true);
  });
});
