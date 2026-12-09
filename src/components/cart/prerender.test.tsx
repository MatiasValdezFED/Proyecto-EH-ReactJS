import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import CartProvider from "./CartProvider";
import CartView from "./CartView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/toast", () => ({ showToast: vi.fn() }));
vi.mock("@/app/checkout/actions", () => ({ createOrder: vi.fn() }));

// Regresión de EH-56: el carrito vive en `localStorage`, así que el HTML del servidor (y el primer
// pintado) no sabe qué mostrar. Antes devolvía `null`: el footer quedaba pegado al header y saltaba
// al llegar el contenido (CLS 0,4 en `/cart` y `/checkout`). Ahora el `main` ya está, con `flex: 1`.
describe.each([
  ["CartView", () => <CartView />],
  ["CheckoutForm", () => <CheckoutForm />],
])("%s antes de leer el carrito guardado", (_name, view) => {
  const html = renderToString(<CartProvider>{view()}</CartProvider>);

  it("renderiza el main para reservar el lugar del contenido", () => {
    expect(html).toMatch(/<main[^>]*aria-busy="true"/);
  });

  it('no muestra todavía "Tu carrito está vacío" ni productos', () => {
    expect(html).not.toContain("Tu carrito está vacío");
    expect(html).not.toContain("<h1");
  });
});
