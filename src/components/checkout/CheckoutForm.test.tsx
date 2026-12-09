import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOrder, type CreateOrderResult } from "@/app/checkout/actions";
import CartProvider, { useCart } from "@/components/cart/CartProvider";
import CartWidget from "@/components/layout/CartWidget";
import CheckoutForm from "./CheckoutForm";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));
// La Server Action toca la base de datos: acá se reemplaza por un doble controlable.
vi.mock("@/app/checkout/actions", () => ({ createOrder: vi.fn() }));

const lana = {
  productId: "lana",
  title: "Lana fina 2-7",
  priceCents: 120000,
  imageUrl: "/images/logo.jpg",
  stock: 5,
};

function SeedCart({ quantity }: { quantity: number }) {
  const { addItem, hydrated } = useCart();
  useEffect(() => {
    // Se espera a que el provider lea el carrito guardado: hidratar reemplaza lo que haya.
    if (hydrated) addItem(lana, quantity);
    // Se carga una sola vez, cuando el carrito termina de hidratar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);
  return null;
}

function renderCheckout(quantity = 2) {
  const user = userEvent.setup();
  render(
    <CartProvider>
      {quantity > 0 && <SeedCart quantity={quantity} />}
      <CartWidget />
      <CheckoutForm />
    </CartProvider>,
  );
  return user;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Teléfono *"), "1122334455");
  await user.type(screen.getByLabelText("Email *"), "ana@example.com");
  await user.type(screen.getByLabelText("Repetí tu email *"), "ana@example.com");
}

const submit = () => screen.getByRole("button", { name: /Enviar información|Enviando/ });

describe("CheckoutForm", () => {
  beforeEach(() => {
    push.mockReset();
    vi.mocked(createOrder).mockReset();
  });

  it("con el carrito vacío muestra el aviso y un link al catálogo, sin formulario", () => {
    renderCheckout(0);

    expect(screen.getByText("Tu carrito está vacío")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver productos" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("muestra el resumen con productos, cantidades y total", () => {
    renderCheckout(2);

    expect(screen.getByText("Lana fina 2-7")).toBeInTheDocument();
    expect(screen.getByText("Cantidad: 2")).toBeInTheDocument();
    expect(screen.getByText("Total").parentElement).toHaveTextContent("2.400,00");
    expect(screen.getByRole("link", { name: "Editar carrito" })).toHaveAttribute("href", "/cart");
  });

  it("en mobile el detalle del resumen se pliega y se abre con el botón", async () => {
    const user = renderCheckout(2);
    const toggle = screen.getByRole("button", { name: /Ver detalle/ });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", expect.stringMatching(/.+/));

    await user.click(toggle);

    const abierto = screen.getByRole("button", { name: /Ocultar detalle/ });
    expect(abierto).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(abierto.getAttribute("aria-controls") ?? "")).toHaveAttribute(
      "data-open",
      "true",
    );
  });

  it("el teléfono descarta los caracteres que no son dígitos", async () => {
    const user = renderCheckout();

    await user.type(screen.getByLabelText("Teléfono *"), "11-2233 abc 4455");

    expect(screen.getByLabelText("Teléfono *")).toHaveValue("1122334455");
  });

  it("muestra el error debajo de cada campo inválido y no envía", async () => {
    const user = renderCheckout();

    await user.type(screen.getByLabelText("Email *"), "no-es-un-mail");
    await user.type(screen.getByLabelText("Repetí tu email *"), "otro@example.com");
    await user.click(submit());

    const phone = screen.getByLabelText("Teléfono *");
    const email = screen.getByLabelText("Email *");
    expect(phone).toHaveAttribute("aria-invalid", "true");
    expect(phone).toHaveAccessibleDescription("El teléfono debe tener entre 8 y 15 dígitos.");
    expect(email).toHaveAccessibleDescription("El correo electrónico no es válido.");
    expect(screen.getByLabelText("Repetí tu email *")).toHaveAccessibleDescription(
      "Los correos electrónicos no coinciden.",
    );
    expect(createOrder).not.toHaveBeenCalled();
  });

  describe("validación en el campo (EH-53)", () => {
    const estado = (label: string) =>
      screen.getByLabelText(label).closest("[data-state]")?.getAttribute("data-state");

    it("no marca error mientras se escribe por primera vez: recién al salir del campo", async () => {
      const user = renderCheckout();

      await user.type(screen.getByLabelText("Teléfono *"), "123");
      expect(screen.getByLabelText("Teléfono *")).not.toHaveAttribute("aria-invalid");
      expect(estado("Teléfono *")).toBe("idle");

      await user.tab();

      expect(screen.getByLabelText("Teléfono *")).toHaveAttribute("aria-invalid", "true");
      expect(estado("Teléfono *")).toBe("error");
      expect(screen.getByText("El teléfono debe tener entre 8 y 15 dígitos.")).toBeInTheDocument();
    });

    it("el error se corrige en vivo y el campo pasa a estado correcto", async () => {
      const user = renderCheckout();
      const phone = screen.getByLabelText("Teléfono *");

      await user.type(phone, "123");
      await user.tab();
      expect(estado("Teléfono *")).toBe("error");

      await user.type(phone, "45678");

      expect(estado("Teléfono *")).toBe("valid");
      expect(phone).not.toHaveAttribute("aria-invalid");
      expect(screen.queryByText("El teléfono debe tener entre 8 y 15 dígitos.")).toBeNull();
    });

    it("un campo opcional vacío no se marca como correcto ni como error", async () => {
      const user = renderCheckout();

      await user.click(screen.getByLabelText("Nombre"));
      await user.tab();

      expect(estado("Nombre")).toBe("idle");
    });

    it("repetir el email: avisa que no coincide y se corrige al igualarlo", async () => {
      const user = renderCheckout();

      await user.type(screen.getByLabelText("Email *"), "ana@example.com");
      await user.type(screen.getByLabelText("Repetí tu email *"), "ana@exampl.com");
      await user.tab();
      expect(screen.getByLabelText("Repetí tu email *")).toHaveAccessibleDescription(
        "Los correos electrónicos no coinciden.",
      );

      await user.type(screen.getByLabelText("Repetí tu email *"), "{Backspace>14/}ana@example.com");

      expect(estado("Repetí tu email *")).toBe("valid");
    });

    it("al enviar con errores el foco va al primer campo inválido", async () => {
      const user = renderCheckout();

      await user.click(submit());

      expect(screen.getByLabelText("Teléfono *")).toHaveFocus();
    });

    it("el error que devuelve el servidor se quita al editar ese campo", async () => {
      vi.mocked(createOrder).mockResolvedValue({
        ok: false,
        message: "Revisá los datos del formulario.",
        fieldErrors: { phone: ["Teléfono rechazado por el servidor."] },
      });
      const user = renderCheckout();

      await fillValid(user);
      await user.click(submit());
      expect(await screen.findByText("Teléfono rechazado por el servidor.")).toBeInTheDocument();
      await waitFor(() => expect(submit()).toBeEnabled());

      await user.type(screen.getByLabelText("Teléfono *"), "6");

      expect(screen.queryByText("Teléfono rechazado por el servidor.")).not.toBeInTheDocument();
    });

    it("mientras se envía, el botón queda ocupado y los campos deshabilitados", async () => {
      let resolve!: (result: CreateOrderResult) => void;
      vi.mocked(createOrder).mockReturnValue(new Promise((r) => (resolve = r)));
      const user = renderCheckout();

      await fillValid(user);
      await user.click(submit());

      expect(submit()).toHaveAttribute("aria-busy", "true");
      expect(screen.getByLabelText("Teléfono *")).toBeDisabled();

      // La acción se resuelve siempre: una transición asíncrona que nunca termina contagiaría a los tests siguientes.
      await act(async () => resolve({ ok: true, orderId: "orden-1" }));
      await waitFor(() => expect(push).toHaveBeenCalledOnce());
    });
  });

  it("envía solo productId y quantity por ítem, sin precios", async () => {
    vi.mocked(createOrder).mockResolvedValue({ ok: true, orderId: "orden-1" });
    const user = renderCheckout(2);

    await fillValid(user);
    await user.click(submit());

    await waitFor(() => expect(createOrder).toHaveBeenCalledOnce());
    expect(createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: "1122334455",
        email: "ana@example.com",
        items: [{ productId: "lana", quantity: 2 }],
      }),
    );
  });

  it("si la orden sale bien vacía el carrito y navega a la página de éxito", async () => {
    vi.mocked(createOrder).mockResolvedValue({ ok: true, orderId: "orden-1" });
    const user = renderCheckout();

    await fillValid(user);
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
    await user.click(submit());

    await waitFor(() => expect(push).toHaveBeenCalledWith("/checkout/success?order=orden-1"));
    expect(screen.getByLabelText("Unidades en el carrito")).not.toHaveTextContent("2");
  });

  it("si la acción falla muestra el mensaje, no vacía el carrito y no navega", async () => {
    vi.mocked(createOrder).mockResolvedValue({
      ok: false,
      message: 'No hay stock suficiente de "Lana fina 2-7". Quedan 1 unidades.',
    });
    const user = renderCheckout();

    await fillValid(user);
    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent("No hay stock suficiente");
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
    expect(screen.queryByText(/Gracias/)).not.toBeInTheDocument();
    // El botón se rehabilita cuando termina la transición, un render después del mensaje de error:
    // leerlo al instante falla de vez en cuando en un runner lento (CI).
    await waitFor(() => expect(submit()).toBeEnabled());
  });

  it("muestra los errores por campo que devuelve el servidor", async () => {
    vi.mocked(createOrder).mockResolvedValue({
      ok: false,
      message: "Revisá los datos del formulario.",
      fieldErrors: { phone: ["Teléfono rechazado por el servidor."] },
    });
    const user = renderCheckout();

    await fillValid(user);
    await user.click(submit());

    expect(await screen.findByText("Teléfono rechazado por el servidor.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Revisá los datos del formulario.");
  });

  it("si la acción lanza un error inesperado muestra un mensaje genérico y no vacía el carrito", async () => {
    vi.mocked(createOrder).mockRejectedValue(new Error("boom"));
    const user = renderCheckout();

    await fillValid(user);
    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos procesar tu pedido");
    expect(screen.getByLabelText("Unidades en el carrito")).toHaveTextContent("2");
  });

  it('deshabilita el botón y muestra "Enviando..." mientras está pendiente; un doble clic crea una sola orden', async () => {
    let resolve!: (result: CreateOrderResult) => void;
    vi.mocked(createOrder).mockReturnValue(new Promise((r) => (resolve = r)));
    const user = renderCheckout();

    await fillValid(user);
    await user.dblClick(submit());

    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent("Enviando...");
    expect(createOrder).toHaveBeenCalledOnce();

    await act(async () => resolve({ ok: true, orderId: "orden-1" }));
    await waitFor(() => expect(push).toHaveBeenCalledOnce());
    expect(createOrder).toHaveBeenCalledOnce();
  });
});
