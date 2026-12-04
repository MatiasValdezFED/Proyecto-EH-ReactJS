import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Sin `globals: true`, Testing Library no se auto-limpia: desmontar tras cada test.
afterEach(() => {
  cleanup();
  // El carrito se guarda en localStorage: sin limpiarlo, un test vería el carrito del anterior.
  window.localStorage.clear();
});
