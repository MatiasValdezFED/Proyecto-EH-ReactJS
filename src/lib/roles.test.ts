import { describe, expect, it } from "vitest";
import { DEFAULT_USER_ROLE, USER_ROLES, isAdminRole, isUserRole } from "./roles";

describe("USER_ROLES", () => {
  it("define exactamente los roles customer y admin", () => {
    expect([...USER_ROLES]).toEqual(["customer", "admin"]);
  });

  it("el rol por defecto es customer, nunca admin", () => {
    expect(DEFAULT_USER_ROLE).toBe("customer");
    expect(isAdminRole(DEFAULT_USER_ROLE)).toBe(false);
  });
});

describe("isUserRole", () => {
  it("acepta los roles válidos", () => {
    for (const role of USER_ROLES) {
      expect(isUserRole(role)).toBe(true);
    }
  });

  it("rechaza valores inválidos, con otra capitalización o que no son texto", () => {
    for (const value of [
      "",
      "user",
      "Admin",
      "ADMIN",
      " admin",
      "constructor",
      null,
      undefined,
      1,
    ]) {
      expect(isUserRole(value)).toBe(false);
    }
  });
});

describe("isAdminRole", () => {
  it("es verdadero solo para admin", () => {
    expect(isAdminRole("admin")).toBe(true);
  });

  it("es falso para customer y para cualquier otro valor", () => {
    for (const value of ["customer", "Admin", "ADMIN", " admin", "", null, undefined, true, {}]) {
      expect(isAdminRole(value)).toBe(false);
    }
  });
});
