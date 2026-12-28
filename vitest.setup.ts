import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Sin `globals: true`, Testing Library no se auto-limpia: desmontar tras cada test.
afterEach(() => {
  cleanup();
  // El carrito se guarda en localStorage: sin limpiarlo, un test vería el carrito del anterior.
  window.localStorage.clear();
});

// El carrito revalida contra el servidor al abrirse (EH-79). Por defecto no responde, así ningún
// test toca la base; los que prueban la revalidación definen la respuesta.
vi.mock("@/app/cart/actions", () => ({
  getCartAvailability: vi.fn(() => new Promise(() => {})),
}));
