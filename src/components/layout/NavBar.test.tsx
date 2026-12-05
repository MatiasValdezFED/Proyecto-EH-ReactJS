import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import { CATEGORIES } from "@/lib/categories";
import NavBar from "./NavBar";

function renderNavBar() {
  return render(
    <CartProvider>
      <NavBar />
    </CartProvider>,
  );
}

describe("NavBar", () => {
  it("el logo se pide con una ruta absoluta, para que cargue en cualquier ruta (EH-31)", () => {
    renderNavBar();

    const logo = screen.getByAltText("Entre Hilos Logo");
    // `next/image` reescribe el `src` hacia el optimizador: se comprueba el original dentro de `url`.
    const src = logo.getAttribute("src") ?? "";
    expect(src.startsWith("/")).toBe(true);
    expect(new URL(src, "http://localhost").searchParams.get("url")).toBe("/images/logo.jpg");
  });

  it("tiene un botón de menú que controla el contenedor colapsable de las categorías (EH-39)", () => {
    renderNavBar();

    const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });
    expect(toggle.getAttribute("aria-controls")).toBe("menu-categorias");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    const menu = document.getElementById("menu-categorias");
    expect(menu).not.toBeNull();
    expect(menu?.classList.contains("navbar-collapse")).toBe(true);
    // Las 7 categorías viven dentro del menú colapsable.
    for (const { label } of CATEGORIES) {
      expect(within(menu as HTMLElement).getByRole("link", { name: label })).toBeTruthy();
    }
  });

  it("el enlace a Nosotros está dentro del menú colapsable (EH-23)", () => {
    renderNavBar();

    const menu = document.getElementById("menu-categorias") as HTMLElement;
    expect(within(menu).getByRole("link", { name: "Nosotros" }).getAttribute("href")).toBe(
      "/nosotros",
    );
  });

  it("el carrito queda fuera del menú colapsable, así que se ve siempre (EH-39)", () => {
    renderNavBar();

    const cart = screen.getByRole("link", { name: "Ver carrito" });
    expect(cart.getAttribute("href")).toBe("/cart");
    expect(document.getElementById("menu-categorias")?.contains(cart)).toBe(false);
  });

  it("al tocar el botón se abre el menú y al elegir una categoría se vuelve a cerrar (EH-39)", async () => {
    const user = userEvent.setup();
    renderNavBar();

    const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });
    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    await user.click(screen.getByRole("link", { name: CATEGORIES[0].label }));
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("el archivo del logo existe en public/, así que llega al build (EH-31)", () => {
    expect(existsSync(join(process.cwd(), "public", "images", "logo.jpg"))).toBe(true);
  });
});
