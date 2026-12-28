import { describe, expect, it } from "vitest";
import { summarizeError } from "./safe-log";

describe("summarizeError (EH-77)", () => {
  it("no incluye los parámetros de una consulta fallida de Drizzle (datos del cliente)", () => {
    const cause = Object.assign(new Error('duplicate key value violates "orders_pkey"'), {
      code: "23505",
      constraint: "orders_pkey",
      table: "orders",
      detail: "Key (email)=(ana@example.com) already exists.",
    });
    const drizzle = Object.assign(
      new Error(
        "Failed query: insert into orders (...) values ($1, $2)\nparams: Ana,ana@example.com,351555",
      ),
      { name: "DrizzleQueryError", params: ["Ana", "ana@example.com"], cause },
    );

    const summary = summarizeError(drizzle);
    expect(summary).toEqual({
      name: "DrizzleQueryError",
      code: "23505",
      constraint: "orders_pkey",
      table: "orders",
    });
    const serialized = JSON.stringify(summary);
    for (const secret of ["ana@example.com", "Ana", "351555", "Failed query"]) {
      expect(serialized).not.toContain(secret);
    }
  });

  it("devuelve solo el tipo si el error no tiene código", () => {
    expect(summarizeError(new TypeError("boom: ana@example.com"))).toEqual({ name: "TypeError" });
  });

  it("tolera valores que no son errores", () => {
    expect(summarizeError(undefined)).toEqual({ name: "undefined" });
    expect(summarizeError("texto con ana@example.com")).toEqual({ name: "string" });
    expect(summarizeError(null)).toEqual({ name: "object" });
  });

  it("descarta códigos con formato raro (no se cuela texto libre)", () => {
    const error = Object.assign(new Error("x"), { code: "ana@example.com con espacios" });
    expect(summarizeError(error)).toEqual({ name: "Error" });
  });

  it("no se cuelga con una cadena de causas circular", () => {
    const a: Record<string, unknown> = { code: "23503" };
    a.cause = a;
    expect(summarizeError(Object.assign(new Error("x"), { cause: a })).code).toBe("23503");
  });
});
