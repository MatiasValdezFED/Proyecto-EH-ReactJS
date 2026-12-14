import { describe, expect, it } from "vitest";
import { checkDatabaseUrl, describeScriptError } from "./script-errors";

describe("checkDatabaseUrl", () => {
  it.each([
    "postgresql://usuario:clave@ep-ejemplo.sa-east-1.aws.neon.tech/neondb?sslmode=require",
    "postgres://usuario:clave@localhost:5432/db",
  ])("acepta %s", (url) => {
    expect(checkDatabaseUrl(url)).toBeNull();
  });

  it("detecta los < > que quedan del ejemplo y no repite el valor", () => {
    const url = "<postgresql://usuario:clave-secreta@host/db>";
    const problem = checkDatabaseUrl(url);
    expect(problem).toContain("< >");
    expect(problem).not.toContain("clave-secreta");
  });

  it.each(["", "no es una url", "mysql://usuario:clave@host/db", "https://example.com"])(
    "rechaza %j",
    (url) => {
      expect(checkDatabaseUrl(url)).toMatch(/postgresql:\/\//);
    },
  );
});

describe("describeScriptError", () => {
  const drizzleError = (cause: Error) =>
    Object.assign(
      new Error(
        'Failed query: insert into "account" (...) values ($1, $2)\nparams: u1,hash-de-la-clave',
      ),
      { cause },
    );

  it("muestra la causa real y no el 'Failed query' con sus parámetros", () => {
    const text = describeScriptError(drizzleError(new Error("fetch failed")));
    expect(text).toBe("Falló una consulta a la base de datos. Causa: fetch failed");
    expect(text).not.toContain("params");
    expect(text).not.toContain("hash-de-la-clave");
  });

  it("sigue una cadena de causas hasta la última", () => {
    const inner = new Error("getaddrinfo ENOTFOUND host-que-no-existe");
    const middle = Object.assign(new Error("Error connecting to database"), { cause: inner });
    expect(describeScriptError(drizzleError(middle))).toContain("ENOTFOUND host-que-no-existe");
  });

  it("si no hay causa, avisa igual sin volcar el mensaje original", () => {
    const text = describeScriptError(new Error("Failed query: select 1\nparams: a@b.co"));
    expect(text).toBe("Falló una consulta a la base de datos.");
  });

  it("no toca el texto de ayuda que menciona el prefijo postgresql://", () => {
    const problem = checkDatabaseUrl("sin-protocolo")!;
    expect(describeScriptError(new Error(problem))).toBe(problem);
  });

  it("deja tal cual los errores propios del script", () => {
    expect(describeScriptError(new Error("Falta DATABASE_URL."))).toBe("Falta DATABASE_URL.");
    expect(describeScriptError("algo raro")).toBe("algo raro");
  });

  it("tapa los secretos y las connection strings que aparezcan en la causa", () => {
    const cause = new Error(
      "password authentication failed (postgresql://usuario:clave-secreta@host/db) clave-super-larga",
    );
    const text = describeScriptError(drizzleError(cause), ["clave-super-larga", undefined, "ab"]);
    expect(text).not.toContain("clave-secreta");
    expect(text).not.toContain("clave-super-larga");
    expect(text).toContain("postgresql://***");
    expect(text).toContain("***");
  });
});
