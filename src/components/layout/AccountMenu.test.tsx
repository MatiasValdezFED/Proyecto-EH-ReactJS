import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({
  session: { data: null, isPending: false } as {
    data: { user: { name?: string | null; email: string; image?: string | null } } | null;
    isPending: boolean;
  },
  signOut: vi.fn(),
}));
const navigation = vi.hoisted(() => ({ pathname: "/category/lanas", refresh: vi.fn() }));

vi.mock("@/lib/auth-client", () => ({
  authClient: { useSession: () => auth.session, signOut: auth.signOut },
}));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
  useRouter: () => ({ refresh: navigation.refresh }),
}));

import AccountMenu from "./AccountMenu";

const ANA = { name: "Ana Pérez", email: "ana@example.com", image: null };

beforeEach(() => {
  vi.clearAllMocks();
  navigation.pathname = "/category/lanas";
  auth.session = { data: null, isPending: false };
  auth.signOut.mockResolvedValue({ error: null });
});

describe("AccountMenu (EH-66)", () => {
  describe("sin sesión", () => {
    it("muestra el enlace 'Ingresar' que vuelve a la página actual", () => {
      render(<AccountMenu />);
      expect(screen.getByRole("link", { name: "Ingresar" })).toHaveAttribute(
        "href",
        "/ingresar?volver=%2Fcategory%2Flanas",
      );
    });

    it("desde la home no agrega destino", () => {
      navigation.pathname = "/";
      render(<AccountMenu />);
      expect(screen.getByRole("link", { name: "Ingresar" })).toHaveAttribute("href", "/ingresar");
    });

    it("mientras consulta la sesión reserva el lugar y no muestra ningún enlace ni botón", () => {
      auth.session = { data: null, isPending: true };
      const { container } = render(<AccountMenu />);
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    });
  });

  describe("con sesión", () => {
    beforeEach(() => {
      auth.session = { data: { user: ANA }, isPending: false };
    });

    it("muestra el nombre en el botón de la cuenta, cerrado al principio", () => {
      render(<AccountMenu />);
      const trigger = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(screen.getByText("Ana Pérez", { selector: "span" })).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Ingresar" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
    });

    it("sin foto muestra la inicial del nombre", () => {
      render(<AccountMenu />);
      expect(screen.getByText("A", { selector: "span[aria-hidden]" })).toBeInTheDocument();
    });

    it("con foto la muestra (decorativa: el nombre ya está en el botón)", () => {
      auth.session = {
        data: { user: { ...ANA, image: "https://lh3.googleusercontent.com/a/foto" } },
        isPending: false,
      };
      const { container } = render(<AccountMenu />);
      expect(container.querySelector("img")).toHaveAttribute("alt", "");
    });

    it("si la foto no carga vuelve a la inicial", () => {
      auth.session = {
        data: { user: { ...ANA, image: "https://lh3.googleusercontent.com/a/rota" } },
        isPending: false,
      };
      const { container } = render(<AccountMenu />);
      const image = container.querySelector("img")!;
      image.dispatchEvent(new Event("error"));
      return waitFor(() => expect(container.querySelector("img")).toBeNull());
    });

    it("sin nombre usa el email", () => {
      auth.session = { data: { user: { name: "", email: "ana@example.com" } }, isPending: false };
      render(<AccountMenu />);
      expect(screen.getByRole("button", { name: "Cuenta de ana@example.com" })).toBeInTheDocument();
    });

    it("se abre con el teclado (Enter) y muestra nombre, email y 'Cerrar sesión'", async () => {
      const user = userEvent.setup();
      render(<AccountMenu />);
      await user.tab();
      const trigger = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
      expect(trigger).toHaveFocus();

      await user.keyboard("{Enter}");
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(trigger).toHaveAttribute(
        "aria-controls",
        screen.getByText("ana@example.com").parentElement!.id,
      );
      expect(screen.getByText("ana@example.com")).toBeVisible();
      expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();

      // Tab llega al botón del panel.
      await user.tab();
      expect(screen.getByRole("button", { name: "Cerrar sesión" })).toHaveFocus();
    });

    it("Escape cierra el panel y devuelve el foco al botón de la cuenta", async () => {
      const user = userEvent.setup();
      render(<AccountMenu />);
      const trigger = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
      await user.click(trigger);
      await user.tab();
      expect(screen.getByRole("button", { name: "Cerrar sesión" })).toHaveFocus();

      await user.keyboard("{Escape}");
      expect(trigger).toHaveAttribute("aria-expanded", "false");
      expect(trigger).toHaveFocus();
    });

    it("tocar afuera lo cierra", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <AccountMenu />
          <p>Otra parte de la página</p>
        </div>,
      );
      const trigger = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
      await user.click(trigger);
      expect(trigger).toHaveAttribute("aria-expanded", "true");
      await user.click(screen.getByText("Otra parte de la página"));
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("salir del panel con Tab lo cierra", async () => {
      const user = userEvent.setup();
      render(
        <div>
          <AccountMenu />
          <a href="/otra">Otro enlace</a>
        </div>,
      );
      const trigger = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
      await user.click(trigger);
      await user.tab();
      await user.tab();
      expect(screen.getByRole("link", { name: "Otro enlace" })).toHaveFocus();
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    it("'Cerrar sesión' cierra la sesión, cierra el panel y refresca la página", async () => {
      const user = userEvent.setup();
      render(<AccountMenu />);
      await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

      await waitFor(() => expect(navigation.refresh).toHaveBeenCalledTimes(1));
      expect(auth.signOut).toHaveBeenCalledTimes(1);
      expect(screen.getByRole("button", { name: "Cuenta de Ana Pérez" })).toHaveAttribute(
        "aria-expanded",
        "false",
      );
    });

    it("el panel no se cierra si el foco se pierde sin destino (el botón se deshabilita)", async () => {
      // Regresión (CI de EH-66): al pulsar "Cerrar sesión" el botón perdía el foco sin
      // `relatedTarget` y el panel se cerraba, ocultando el mensaje de error.
      const user = userEvent.setup();
      render(<AccountMenu />);
      const trigger = screen.getByRole("button", { name: "Cuenta de Ana Pérez" });
      await user.click(trigger);
      const signOut = screen.getByRole("button", { name: "Cerrar sesión" });
      signOut.focus();

      fireEvent.blur(signOut, { relatedTarget: null });

      expect(trigger).toHaveAttribute("aria-expanded", "true");
      expect(signOut).toBeVisible();
    });

    it("mientras cierra la sesión el botón conserva el foco (no se deshabilita del todo)", async () => {
      const user = userEvent.setup();
      let finish: (value: unknown) => void = () => undefined;
      auth.signOut.mockReturnValue(new Promise((resolve) => (finish = resolve)));
      render(<AccountMenu />);
      await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

      const busyButton = await screen.findByRole("button", { name: "Cerrando sesión..." });
      expect(busyButton).toHaveAttribute("aria-disabled", "true");
      expect(busyButton).toHaveFocus();
      // Un segundo clic no manda otro pedido.
      await user.click(busyButton);
      expect(auth.signOut).toHaveBeenCalledTimes(1);
      finish({ error: null });
    });

    it("si no se pudo cerrar la sesión lo avisa y no refresca", async () => {
      const user = userEvent.setup();
      auth.signOut.mockResolvedValue({ error: { status: 500 } });
      render(<AccountMenu />);
      await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));

      expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cerrar la sesión");
      expect(navigation.refresh).not.toHaveBeenCalled();
      // El panel sigue abierto: el error se ve.
      expect(screen.getByRole("button", { name: "Cuenta de Ana Pérez" })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
    });

    it("si se cae la conexión al cerrar la sesión también lo avisa", async () => {
      const user = userEvent.setup();
      auth.signOut.mockRejectedValue(new Error("network"));
      render(<AccountMenu />);
      await user.click(screen.getByRole("button", { name: "Cuenta de Ana Pérez" }));
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
      expect(await screen.findByRole("alert")).toBeInTheDocument();
    });
  });
});
