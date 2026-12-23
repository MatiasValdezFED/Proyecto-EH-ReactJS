import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const setProductPublished = vi.fn();
const deleteProduct = vi.fn();
const showToast = vi.fn();
const refresh = vi.fn();
const push = vi.fn();
vi.mock("@/app/admin/(panel)/productos/actions", () => ({
  setProductPublished: (...args: unknown[]) => setProductPublished(...args),
  deleteProduct: (...args: unknown[]) => deleteProduct(...args),
}));
vi.mock("@/lib/toast", () => ({ showToast: (...args: unknown[]) => showToast(...args) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push }) }));

import ProductActions from "./ProductActions";

const setup = (props: Partial<React.ComponentProps<typeof ProductActions>> = {}) =>
  render(<ProductActions productId="p1" title="Lana merino" published {...props} />);

beforeEach(() => {
  vi.clearAllMocks();
  setProductPublished.mockResolvedValue({ ok: true, published: false });
  deleteProduct.mockResolvedValue({ ok: true });
});

describe("ProductActions (EH-74)", () => {
  it("Ocultar se aplica al instante, avisa y refresca la lista", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Ocultar Lana merino" }));

    expect(setProductPublished).toHaveBeenCalledWith({ id: "p1", published: false });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(showToast).toHaveBeenCalledWith("Producto oculto", expect.any(String));
  });

  it("un producto oculto ofrece Mostrar", async () => {
    const user = userEvent.setup();
    setProductPublished.mockResolvedValue({ ok: true, published: true });
    setup({ published: false });
    await user.click(screen.getByRole("button", { name: "Mostrar Lana merino" }));

    expect(setProductPublished).toHaveBeenCalledWith({ id: "p1", published: true });
    await waitFor(() =>
      expect(showToast).toHaveBeenCalledWith("Producto visible en la tienda", expect.any(String)),
    );
  });

  it("si falla ocultar, avisa y no refresca", async () => {
    const user = userEvent.setup();
    setProductPublished.mockResolvedValue({ ok: false, message: "No pudimos." });
    setup();
    await user.click(screen.getByRole("button", { name: "Ocultar Lana merino" }));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith("No pudimos.", expect.any(String)));
    expect(refresh).not.toHaveBeenCalled();
  });

  it("Eliminar no borra nada hasta confirmar: abre el diálogo con 'no se puede deshacer'", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));

    const dialog = screen.getByRole("alertdialog", { name: "¿Eliminar este producto?" });
    expect(dialog).toHaveTextContent("Esto no se puede deshacer");
    expect(deleteProduct).not.toHaveBeenCalled();
  });

  it("cancelar el diálogo no elimina y devuelve el foco", async () => {
    const user = userEvent.setup();
    setup();
    const opener = screen.getByRole("button", { name: "Eliminar Lana merino" });
    await user.click(opener);
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(deleteProduct).not.toHaveBeenCalled();
    expect(opener).toHaveFocus();
  });

  it("confirmar elimina, cierra el diálogo, avisa y refresca", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    expect(deleteProduct).toHaveBeenCalledWith({ id: "p1" });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(showToast).toHaveBeenCalledWith("Producto eliminado", expect.any(String));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("desde la edición, al eliminar vuelve a la lista con el aviso", async () => {
    const user = userEvent.setup();
    setup({ afterDelete: "list" });
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/productos?eliminado=1"));
    expect(refresh).not.toHaveBeenCalled();
  });

  it("con pedidos explica por qué no se elimina y ofrece ocultarlo", async () => {
    const user = userEvent.setup();
    deleteProduct.mockResolvedValue({
      ok: false,
      reason: "has-orders",
      message: "Aparece en pedidos. Podés ocultarlo.",
    });
    setup();
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    const dialog = await screen.findByRole("alertdialog", { name: "No se puede eliminar" });
    expect(dialog).toHaveTextContent("Aparece en pedidos");
    expect(refresh).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Ocultar producto" }));
    expect(setProductPublished).toHaveBeenCalledWith({ id: "p1", published: false });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(refresh).toHaveBeenCalled();
  });

  it("con pedidos y ya oculto, solo informa (no ofrece ocultar de nuevo)", async () => {
    const user = userEvent.setup();
    deleteProduct.mockResolvedValue({
      ok: false,
      reason: "has-orders",
      message: "Aparece en pedidos.",
    });
    setup({ published: false });
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    await screen.findByRole("alertdialog", { name: "No se puede eliminar" });
    expect(screen.queryByRole("button", { name: "Ocultar producto" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Entendido" })).toBeVisible();
  });

  it("un error al eliminar se muestra dentro del diálogo, que sigue abierto", async () => {
    const user = userEvent.setup();
    deleteProduct.mockResolvedValue({
      ok: false,
      reason: "error",
      message: "No pudimos eliminar.",
    });
    setup();
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos eliminar.");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("si se cae la conexión al eliminar, avisa y deja el diálogo abierto", async () => {
    const user = userEvent.setup();
    deleteProduct.mockRejectedValue(new Error("network"));
    setup();
    await user.click(screen.getByRole("button", { name: "Eliminar Lana merino" }));
    await user.click(screen.getByRole("button", { name: "Eliminar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos conectar");
  });
});
