import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import { CATEGORIES } from "@/lib/categories";
import NavBar from "./NavBar";

const navigation = vi.hoisted(() => ({ pathname: "/" as string | null, push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ push: navigation.push }),
}));

// La sesión se consulta por red desde el menú de cuenta (EH-66): acá se simula sin sesión.
vi.mock("@/lib/auth-client", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }), signOut: vi.fn() },
}));

function renderNavBar() {
  return render(
    <CartProvider>
      <NavBar />
    </CartProvider>,
  );
}

const principal = () => screen.getByRole("navigation", { name: "Principal" });

describe("NavBar", () => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
  });

  it("tiene el enlace 'Ingresar' del menú de cuenta, que vuelve a la página actual (EH-66)", () => {
    navigation.pathname = "/category/lanas";
    renderNavBar();
    expect(screen.getByRole("link", { name: "Ingresar" })).toHaveAttribute(
      "href",
      "/ingresar?volver=%2Fcategory%2Flanas",
    );
  });

  it("el logo se pide con una ruta absoluta, para que cargue en cualquier ruta (EH-31)", () => {
    renderNavBar();

    const logo = screen.getByAltText("Entre Hilos Logo");
    // `next/image` reescribe el `src` hacia el optimizador: se comprueba el original dentro de `url`.
    const src = logo.getAttribute("src") ?? "";
    expect(src.startsWith("/")).toBe(true);
    expect(new URL(src, "http://localhost").searchParams.get("url")).toBe("/images/logo.jpg");
  });

  it("el archivo del logo existe en public/, así que llega al build (EH-31)", () => {
    expect(existsSync(join(process.cwd(), "public", "images", "logo.jpg"))).toBe(true);
  });

  it("el logo lleva a la home", () => {
    renderNavBar();

    expect(screen.getByRole("link", { name: "Entre Hilos Logo" })).toHaveAttribute("href", "/");
  });

  describe("enlaces", () => {
    it("la barra tiene las 7 categorías y Nosotros (EH-23)", () => {
      renderNavBar();

      const links = within(principal()).getAllByRole("link");
      expect(links.map((link) => link.textContent)).toEqual([
        ...CATEGORIES.map(({ label }) => label),
        "Nosotros",
      ]);
      for (const { slug, label } of CATEGORIES) {
        expect(within(principal()).getByRole("link", { name: label })).toHaveAttribute(
          "href",
          `/category/${slug}`,
        );
      }
      expect(within(principal()).getByRole("link", { name: "Nosotros" })).toHaveAttribute(
        "href",
        "/nosotros",
      );
    });

    it("marca el enlace de la ruta actual con aria-current", () => {
      navigation.pathname = "/category/lanas";
      renderNavBar();

      const current = within(principal()).getAllByRole("link", { current: "page" });
      expect(current).toHaveLength(1);
      expect(current[0]).toHaveTextContent("Lanas");
    });

    it("marca Nosotros cuando se está en /nosotros", () => {
      navigation.pathname = "/nosotros";
      renderNavBar();

      expect(within(principal()).getByRole("link", { current: "page" })).toHaveTextContent(
        "Nosotros",
      );
    });

    it("en rutas sin enlace propio (home, detalle) no marca ninguno", () => {
      for (const pathname of ["/", "/item/abc", "/cart", null]) {
        navigation.pathname = pathname;
        const { unmount } = renderNavBar();
        expect(within(principal()).queryByRole("link", { current: "page" })).toBeNull();
        unmount();
      }
    });
  });

  describe("carrito", () => {
    it("queda fuera del panel, así que se ve siempre (EH-39)", () => {
      renderNavBar();

      const cart = screen.getByRole("button", { name: "Abrir carrito" });
      expect(principal()).not.toContainElement(cart);
      expect(screen.getByRole("dialog", { hidden: true })).not.toContainElement(cart);
    });

    it("abre el mini-carrito y avisa su estado con aria-expanded (EH-49)", async () => {
      const user = userEvent.setup();
      renderNavBar();

      const cart = screen.getByRole("button", { name: "Abrir carrito" });
      expect(cart).toHaveAttribute("aria-controls", "mini-carrito");
      expect(cart).toHaveAttribute("aria-haspopup", "dialog");
      expect(cart).toHaveAttribute("aria-expanded", "false");

      await user.click(cart);

      expect(cart).toHaveAttribute("aria-expanded", "true");
    });
  });

  describe("menú móvil (panel lateral)", () => {
    it("el botón controla el panel y avisa su estado con aria-expanded (EH-39)", async () => {
      const user = userEvent.setup();
      renderNavBar();

      const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });
      expect(toggle).toHaveAttribute("aria-controls", "menu-categorias");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

      await user.click(toggle);

      expect(toggle).toHaveAttribute("aria-expanded", "true");
      const panel = screen.getByRole("dialog", { name: "Menú" });
      expect(panel).toHaveAttribute("id", "menu-categorias");
    });

    it("el panel lista las categorías y Nosotros", async () => {
      const user = userEvent.setup();
      renderNavBar();
      await user.click(screen.getByRole("button", { name: "Abrir menú de categorías" }));

      const nav = within(screen.getByRole("dialog")).getByRole("navigation", {
        name: "Categorías",
      });
      for (const { label } of CATEGORIES) {
        expect(within(nav).getByRole("link", { name: label })).toBeInTheDocument();
      }
      expect(within(nav).getByRole("link", { name: "Nosotros" })).toHaveAttribute(
        "href",
        "/nosotros",
      );
    });

    it("al abrir, el foco entra al panel; Esc lo cierra y el foco vuelve al botón", async () => {
      const user = userEvent.setup();
      renderNavBar();
      const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });

      await user.click(toggle);
      expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);

      await user.keyboard("{Escape}");
      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(toggle).toHaveFocus();
      expect(document.body.style.overflow).toBe("");
    });

    it("el foco queda atrapado en el panel con Tab y Shift+Tab", async () => {
      const user = userEvent.setup();
      renderNavBar();
      await user.click(screen.getByRole("button", { name: "Abrir menú de categorías" }));
      const panel = screen.getByRole("dialog");

      for (let i = 0; i < CATEGORIES.length + 4; i++) {
        await user.tab();
        expect(panel).toContainElement(document.activeElement as HTMLElement);
      }
      for (let i = 0; i < CATEGORIES.length + 4; i++) {
        await user.tab({ shift: true });
        expect(panel).toContainElement(document.activeElement as HTMLElement);
      }
    });

    it("al elegir una categoría el panel se cierra (EH-39)", async () => {
      const user = userEvent.setup();
      renderNavBar();
      const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });
      await user.click(toggle);

      await user.click(
        within(screen.getByRole("dialog")).getByRole("link", { name: CATEGORIES[0].label }),
      );

      expect(toggle).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("se cierra cuando cambia la ruta (navegación hecha por otro lado)", async () => {
      const user = userEvent.setup();
      const { rerender } = renderNavBar();
      const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });
      await user.click(toggle);

      navigation.pathname = "/nosotros";
      rerender(
        <CartProvider>
          <NavBar />
        </CartProvider>,
      );

      expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    it("se cierra si la ventana crece hasta mostrar las categorías en la barra", async () => {
      const user = userEvent.setup();
      let onChange: () => void = () => {};
      const media = { matches: false } as { matches: boolean };
      vi.stubGlobal(
        "matchMedia",
        vi.fn(() => ({
          get matches() {
            return media.matches;
          },
          addEventListener: (_: string, listener: () => void) => (onChange = listener),
          removeEventListener: () => {},
        })),
      );
      renderNavBar();
      const toggle = screen.getByRole("button", { name: "Abrir menú de categorías" });
      await user.click(toggle);
      expect(toggle).toHaveAttribute("aria-expanded", "true");

      media.matches = true;
      act(() => onChange());

      expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    it("marca el enlace actual también dentro del panel", async () => {
      navigation.pathname = "/category/tinturas";
      const user = userEvent.setup();
      renderNavBar();
      await user.click(screen.getByRole("button", { name: "Abrir menú de categorías" }));

      expect(
        within(screen.getByRole("dialog")).getByRole("link", { current: "page" }),
      ).toHaveTextContent("Tinturas");
    });
  });

  describe("buscador", () => {
    it("está disponible en el encabezado y abre una búsqueda hacia /?q=…", async () => {
      const user = userEvent.setup();
      navigation.push.mockClear();
      renderNavBar();

      await user.click(screen.getByRole("button", { name: "Abrir búsqueda" }));
      await user.type(screen.getByRole("searchbox"), "elástico{Enter}");

      expect(navigation.push).toHaveBeenCalledWith("/?q=el%C3%A1stico");
    });
  });

  describe("compactado al hacer scroll", () => {
    function scrollTo(y: number) {
      Object.defineProperty(window, "scrollY", { value: y, configurable: true });
      act(() => {
        window.dispatchEvent(new Event("scroll"));
      });
    }

    afterEach(() => scrollTo(0));

    it("arriba de todo el encabezado está completo; al bajar se compacta y al volver se expande", () => {
      renderNavBar();
      const header = screen.getByRole("banner");
      expect(header).toHaveAttribute("data-scrolled", "false");

      scrollTo(200);
      expect(header).toHaveAttribute("data-scrolled", "true");

      scrollTo(0);
      expect(header).toHaveAttribute("data-scrolled", "false");
    });

    it("un desplazamiento mínimo (menos de 8 px) no lo compacta", () => {
      renderNavBar();

      scrollTo(5);

      expect(screen.getByRole("banner")).toHaveAttribute("data-scrolled", "false");
    });
  });
});
