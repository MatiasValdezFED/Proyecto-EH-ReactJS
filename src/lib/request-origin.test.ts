import { describe, expect, it } from "vitest";
import { isSameOriginRequest } from "./request-origin";

const request = (headers: Record<string, string>, url = "https://entrehilos.example/api/x") =>
  new Request(url, { method: "POST", headers });

describe("isSameOriginRequest (EH-77)", () => {
  it("acepta un pedido del propio sitio", () => {
    expect(
      isSameOriginRequest(
        request({ origin: "https://entrehilos.example", host: "entrehilos.example" }),
      ),
    ).toBe(true);
  });

  it("rechaza un Origin de otro sitio", () => {
    expect(
      isSameOriginRequest(request({ origin: "https://malo.example", host: "entrehilos.example" })),
    ).toBe(false);
  });

  it("rechaza un subdominio y un puerto distintos (no son el mismo origen)", () => {
    const host = "entrehilos.example";
    expect(isSameOriginRequest(request({ origin: "https://evil.entrehilos.example", host }))).toBe(
      false,
    );
    expect(isSameOriginRequest(request({ origin: "https://entrehilos.example:8443", host }))).toBe(
      false,
    );
  });

  it("rechaza `Origin: null` y un Origin ilegible", () => {
    expect(isSameOriginRequest(request({ origin: "null", host: "entrehilos.example" }))).toBe(
      false,
    );
    expect(isSameOriginRequest(request({ origin: "no es una url" }))).toBe(false);
  });

  it("detrás de un proxy compara con X-Forwarded-Host", () => {
    expect(
      isSameOriginRequest(
        request({
          origin: "https://entrehilos.example",
          host: "interno.vercel.app",
          "x-forwarded-host": "entrehilos.example",
        }),
      ),
    ).toBe(true);
  });

  it("sin Origin, usa Sec-Fetch-Site: cross-site y same-site se rechazan", () => {
    expect(isSameOriginRequest(request({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOriginRequest(request({ "sec-fetch-site": "same-site" }))).toBe(false);
    expect(isSameOriginRequest(request({ "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOriginRequest(request({ "sec-fetch-site": "none" }))).toBe(true);
  });

  it("sin ninguna de las dos cabeceras (no es un navegador) no hay evidencia de otro sitio", () => {
    expect(isSameOriginRequest(request({}))).toBe(true);
  });
});
