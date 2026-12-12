import { describe, expect, it } from "vitest";
import {
  ADMIN_PASSWORD_MIN_LENGTH,
  adminCredentialsSchema,
  adminLoginSchema,
} from "./admin-credentials";

const valid = { email: "duena@example.com", password: "a".repeat(ADMIN_PASSWORD_MIN_LENGTH) };

describe("adminCredentialsSchema", () => {
  it("acepta un email válido y una contraseña de al menos 12 caracteres", () => {
    const parsed = adminCredentialsSchema.parse(valid);
    expect(parsed).toEqual({ ...valid, name: "Administradora" });
  });

  it("normaliza el email (espacios y mayúsculas)", () => {
    expect(adminCredentialsSchema.parse({ ...valid, email: "  Duena@Example.COM " }).email).toBe(
      "duena@example.com",
    );
  });

  it.each(["", "sin-arroba", "a@", "@example.com", "a b@example.com"])(
    "rechaza el email %j",
    (email) => {
      expect(adminCredentialsSchema.safeParse({ ...valid, email }).success).toBe(false);
    },
  );

  it("rechaza una contraseña de menos de 12 caracteres", () => {
    const result = adminCredentialsSchema.safeParse({ ...valid, password: "a".repeat(11) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toContain("12 caracteres");
  });

  it("rechaza una contraseña más larga que el tope de la librería", () => {
    expect(adminCredentialsSchema.safeParse({ ...valid, password: "a".repeat(129) }).success).toBe(
      false,
    );
  });

  it("no recorta la contraseña: los espacios cuentan", () => {
    expect(adminCredentialsSchema.safeParse({ ...valid, password: " ".repeat(12) }).success).toBe(
      true,
    );
  });

  it("el error no incluye el valor de la contraseña", () => {
    const secret = "corta-123";
    const result = adminCredentialsSchema.safeParse({ ...valid, password: secret });
    expect(JSON.stringify(result.error?.issues)).not.toContain(secret);
  });
});

describe("adminLoginSchema", () => {
  it("rechaza campos vacíos", () => {
    expect(adminLoginSchema.safeParse({ email: "", password: "x" }).success).toBe(false);
    expect(adminLoginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(adminLoginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});
