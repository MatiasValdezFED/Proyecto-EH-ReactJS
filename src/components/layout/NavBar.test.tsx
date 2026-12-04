import { render, screen } from "@testing-library/react";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import NavBar from "./NavBar";

describe("NavBar", () => {
  it("el logo se pide con una ruta absoluta, para que cargue en cualquier ruta (EH-31)", () => {
    render(
      <CartProvider>
        <NavBar />
      </CartProvider>,
    );

    const logo = screen.getByAltText("Entre Hilos Logo");
    // `next/image` reescribe el `src` hacia el optimizador: se comprueba el original dentro de `url`.
    const src = logo.getAttribute("src") ?? "";
    expect(src.startsWith("/")).toBe(true);
    expect(new URL(src, "http://localhost").searchParams.get("url")).toBe("/images/logo.jpg");
  });

  it("el archivo del logo existe en public/, así que llega al build (EH-31)", () => {
    expect(existsSync(join(process.cwd(), "public", "images", "logo.jpg"))).toBe(true);
  });
});
