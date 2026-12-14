import { describe, expect, it } from "vitest";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_PASSWORD_MIN_LENGTH,
  adminCredentialsSchema,
  adminLoginSchema,
  changePasswordSchema,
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

describe("changePasswordSchema (EH-68)", () => {
  const current = "clave-actual-123";
  const next = "a".repeat(ADMIN_PASSWORD_MIN_LENGTH);
  const valid = { currentPassword: current, newPassword: next, confirmPassword: next };
  const firstIssue = (input: unknown) => {
    const result = changePasswordSchema.safeParse(input);
    return result.success ? null : result.error.issues[0];
  };

  it("acepta la actual, una nueva de largo suficiente y su repetición", () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it("exige la contraseña actual", () => {
    const issue = firstIssue({ ...valid, currentPassword: "" });
    expect(issue?.path).toEqual(["currentPassword"]);
  });

  it("la nueva exige el mismo mínimo que el script de creación (12)", () => {
    const short = "a".repeat(ADMIN_PASSWORD_MIN_LENGTH - 1);
    const issue = firstIssue({ ...valid, newPassword: short, confirmPassword: short });
    expect(issue?.path).toEqual(["newPassword"]);
    expect(issue?.message).toContain(String(ADMIN_PASSWORD_MIN_LENGTH));
  });

  it("la nueva no puede superar el tope de la librería", () => {
    const long = "a".repeat(ADMIN_PASSWORD_MAX_LENGTH + 1);
    expect(firstIssue({ ...valid, newPassword: long, confirmPassword: long })?.path).toEqual([
      "newPassword",
    ]);
  });

  it("la nueva tiene que ser distinta de la actual", () => {
    const same = "una-clave-larga-123";
    const issue = firstIssue({ currentPassword: same, newPassword: same, confirmPassword: same });
    expect(issue?.path).toEqual(["newPassword"]);
  });

  it("la repetición tiene que coincidir", () => {
    const issue = firstIssue({ ...valid, confirmPassword: `${next}x` });
    expect(issue?.path).toEqual(["confirmPassword"]);
  });

  it("los mensajes no incluyen las contraseñas", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: current,
      newPassword: "corta-9",
      confirmPassword: "otra",
    });
    const messages = JSON.stringify(result.error?.issues);
    expect(messages).not.toContain(current);
    expect(messages).not.toContain("corta-9");
  });
});
