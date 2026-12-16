import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORIES } from "@/lib/categories";

const createProduct = vi.fn();
const updateProduct = vi.fn();
const uploadProductImage = vi.fn();
vi.mock("@/app/admin/(panel)/productos/nuevo/actions", () => ({
  createProduct: (...args: unknown[]) => createProduct(...args),
}));
vi.mock("@/app/admin/(panel)/productos/[id]/editar/actions", () => ({
  updateProduct: (...args: unknown[]) => updateProduct(...args),
}));
vi.mock("@/lib/images/client-upload", () => ({
  uploadProductImage: (...args: unknown[]) => uploadProductImage(...args),
}));

import ProductForm from "./ProductForm";

const PHOTO_URL = "https://abc.public.blob.vercel-storage.com/products/x.png";
const photo = (name = "foto.png", type = "image/png", size = 2048) => {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
};

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nombre"), "Lana merino");
  await user.selectOptions(screen.getByLabelText("Categoría"), "lanas");
  await user.type(screen.getByLabelText(/Precio/), "1.234,50");
  await user.type(screen.getByLabelText("Stock"), "12");
}

beforeEach(() => {
  vi.clearAllMocks();
  createProduct.mockResolvedValue({ ok: false, message: "No pudimos guardar el producto." });
  uploadProductImage.mockResolvedValue({ ok: true, url: PHOTO_URL });
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});

describe("ProductForm (EH-72)", () => {
  it("tiene un campo por dato, la categoría sale de CATEGORIES y publicar viene activado", () => {
    render(<ProductForm />);

    for (const label of ["Nombre", "Categoría", /^Descripción/, /Precio/, "Stock", /^Foto/]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    const options = screen.getAllByRole("option").map((option) => option.getAttribute("value"));
    expect(options).toEqual(["", ...CATEGORIES.map(({ slug }) => slug)]);
    expect(screen.getByLabelText(/^Descripción/)).toHaveTextContent("");
    expect(screen.getByLabelText(/Mostrar en la tienda/)).toBeChecked();
    // En el celular `image/*` ofrece sacar la foto en el momento.
    expect(screen.getByLabelText(/^Foto/)).toHaveAttribute("accept", "image/*");
    expect(screen.getByLabelText(/^Foto/)).toHaveAttribute("type", "file");
  });

  it("con datos inválidos muestra un error por campo, enfoca el primero y no envía nada", async () => {
    const user = userEvent.setup();
    render(<ProductForm />);

    await user.type(screen.getByLabelText(/Precio/), "gratis");
    await user.click(screen.getByRole("button", { name: "Guardar producto" }));

    expect(screen.getByText("Escribí el nombre del producto.")).toBeInTheDocument();
    expect(screen.getByText("Elegí una categoría.")).toBeInTheDocument();
    expect(
      screen.getByText("Escribí el precio con números, por ejemplo 1.234,50."),
    ).toBeInTheDocument();
    expect(screen.getByText("Indicá cuántas unidades hay.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveFocus();
    expect(screen.getByLabelText("Nombre")).toHaveAttribute("aria-invalid", "true");
    expect(createProduct).not.toHaveBeenCalled();
    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("envía los datos tal cual (el servidor convierte el precio) con un id generado", async () => {
    const user = userEvent.setup();
    render(<ProductForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Guardar producto" }));

    await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(1));
    expect(createProduct).toHaveBeenCalledWith({
      id: expect.stringMatching(/^[0-9a-f-]{36}$/),
      title: "Lana merino",
      category: "lanas",
      description: "",
      price: "1.234,50",
      stock: "12",
      imageUrl: "",
      published: true,
    });
    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("desactivar 'Mostrar en la tienda' lo guarda como borrador", async () => {
    const user = userEvent.setup();
    render(<ProductForm />);
    await fillValid(user);
    await user.click(screen.getByLabelText(/Mostrar en la tienda/));
    await user.click(screen.getByRole("button", { name: "Guardar producto" }));

    await waitFor(() => expect(createProduct).toHaveBeenCalled());
    expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({ published: false }));
  });

  it("si el servidor falla conserva lo tipeado, muestra los errores y deja reintentar", async () => {
    const user = userEvent.setup();
    createProduct.mockResolvedValue({
      ok: false,
      message: "Revisá los datos del formulario.",
      fieldErrors: { price: "El precio tiene que ser mayor a 0." },
    });
    render(<ProductForm />);
    await user.type(screen.getByLabelText(/^Descripción/), "Suave");
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Guardar producto" }));

    expect(await screen.findByText("El precio tiene que ser mayor a 0.")).toBeInTheDocument();
    expect(screen.getByText("Revisá los datos del formulario.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Lana merino");
    expect(screen.getByLabelText("Categoría")).toHaveValue("lanas");
    expect(screen.getByLabelText(/^Descripción/)).toHaveValue("Suave");
    expect(screen.getByLabelText(/Precio/)).toHaveValue("1.234,50");
    expect(screen.getByLabelText("Stock")).toHaveValue("12");
    expect(screen.getByRole("button", { name: "Guardar producto" })).toBeEnabled();
  });

  it("si se cae la conexión avisa y conserva lo tipeado", async () => {
    const user = userEvent.setup();
    createProduct.mockRejectedValue(new Error("network"));
    render(<ProductForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Guardar producto" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos conectar");
    expect(screen.getByLabelText("Nombre")).toHaveValue("Lana merino");
    expect(screen.getByRole("button", { name: "Guardar producto" })).toBeEnabled();
  });

  it("un doble clic no envía dos veces: el botón se bloquea mientras guarda", async () => {
    const user = userEvent.setup();
    let finish: (value: unknown) => void = () => undefined;
    createProduct.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<ProductForm />);
    await fillValid(user);

    const button = screen.getByRole("button", { name: "Guardar producto" });
    await user.dblClick(button);

    await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("button", { name: "Guardando..." })).toBeDisabled();
    expect(screen.getByLabelText("Nombre")).toBeDisabled();
    // Ni siquiera con Enter en un campo: el formulario ya está enviándose.
    await act(async () => finish({ ok: false, message: "No pudimos guardar el producto." }));
    expect(createProduct).toHaveBeenCalledTimes(1);
  });

  describe("foto", () => {
    it("muestra la vista previa y 'Quitar foto' la saca", async () => {
      const user = userEvent.setup();
      render(<ProductForm />);
      await user.upload(screen.getByLabelText(/^Foto/), photo());

      expect(screen.getByAltText("Vista previa de la foto elegida")).toHaveAttribute(
        "src",
        "blob:preview",
      );
      await user.click(screen.getByRole("button", { name: "Quitar foto" }));
      expect(screen.queryByAltText("Vista previa de la foto elegida")).not.toBeInTheDocument();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
    });

    it("sube la foto al guardar y manda solo su URL", async () => {
      const user = userEvent.setup();
      const file = photo();
      render(<ProductForm />);
      await fillValid(user);
      await user.upload(screen.getByLabelText(/^Foto/), file);
      await user.click(screen.getByRole("button", { name: "Guardar producto" }));

      await waitFor(() => expect(createProduct).toHaveBeenCalled());
      expect(uploadProductImage).toHaveBeenCalledWith(file);
      expect(createProduct).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: PHOTO_URL }));
    });

    it("un archivo que no es imagen o es muy grande se rechaza al elegirlo", async () => {
      const user = userEvent.setup({ applyAccept: false });
      render(<ProductForm />);
      const input = screen.getByLabelText(/^Foto/);

      await user.upload(input, photo("nota.pdf", "application/pdf"));
      expect(screen.getByText("La imagen tiene que ser JPEG, PNG o WebP.")).toBeInTheDocument();

      await user.upload(input, photo("grande.png", "image/png", 6 * 1024 * 1024));
      expect(screen.getByText(/pesa más de 5 MB/)).toBeInTheDocument();
      expect(screen.queryByAltText("Vista previa de la foto elegida")).not.toBeInTheDocument();
    });

    it("si falla la subida lo dice en el campo, no guarda y conserva lo tipeado", async () => {
      const user = userEvent.setup();
      uploadProductImage.mockResolvedValue({ ok: false, error: "No se pudo subir la imagen." });
      render(<ProductForm />);
      await fillValid(user);
      await user.upload(screen.getByLabelText(/^Foto/), photo());
      await user.click(screen.getByRole("button", { name: "Guardar producto" }));

      expect(await screen.findByText("No se pudo subir la imagen.")).toBeInTheDocument();
      expect(createProduct).not.toHaveBeenCalled();
      expect(screen.getByLabelText("Nombre")).toHaveValue("Lana merino");
      expect(screen.getByRole("button", { name: "Guardar producto" })).toBeEnabled();
    });

    it("al reintentar tras un rechazo del servidor sube la foto de nuevo y reusa el mismo id", async () => {
      const user = userEvent.setup();
      render(<ProductForm />);
      await fillValid(user);
      await user.upload(screen.getByLabelText(/^Foto/), photo());

      await user.click(screen.getByRole("button", { name: "Guardar producto" }));
      await screen.findByText("No pudimos guardar el producto.");
      await user.click(screen.getByRole("button", { name: "Guardar producto" }));
      await waitFor(() => expect(createProduct).toHaveBeenCalledTimes(2));

      // El servidor borra la foto cuando rechaza el producto, así que hay que subirla otra vez.
      expect(uploadProductImage).toHaveBeenCalledTimes(2);
      const [first, second] = createProduct.mock.calls.map(([input]) => input.id);
      expect(first).toBe(second);
    });
  });
});

describe("ProductForm: editar un producto (EH-73)", () => {
  const product = {
    id: "firestore-1",
    title: "Lana merino",
    category: "lanas",
    description: "Suave",
    priceCents: 123450,
    stock: 20,
    imageUrl: PHOTO_URL,
    published: false,
  };

  beforeEach(() => {
    updateProduct.mockResolvedValue({ ok: false, message: "No pudimos guardar los cambios." });
  });

  it("precarga todos los datos: el precio vuelve a pesos y la foto actual se ve", () => {
    render(<ProductForm product={product} />);

    expect(screen.getByRole("form", { name: "Editar un producto" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Lana merino");
    expect(screen.getByLabelText("Categoría")).toHaveValue("lanas");
    expect(screen.getByLabelText(/^Descripción/)).toHaveValue("Suave");
    expect(screen.getByLabelText(/Precio/)).toHaveValue("1234,50");
    expect(screen.getByLabelText("Stock")).toHaveValue("20");
    expect(screen.getByLabelText(/Mostrar en la tienda/)).not.toBeChecked();
    expect(screen.getByAltText("Foto actual del producto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeInTheDocument();
  });

  it("aclara que cambiar el precio no altera los pedidos anteriores", () => {
    render(<ProductForm product={product} />);
    expect(screen.getByText(/no modifica los pedidos que ya se hicieron/)).toBeInTheDocument();
  });

  it("guarda con updateProduct, con el mismo id y la foto actual sin tocar", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={product} />);
    await user.clear(screen.getByLabelText(/Precio/));
    await user.type(screen.getByLabelText(/Precio/), "1.300,25");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(updateProduct).toHaveBeenCalledTimes(1));
    expect(createProduct).not.toHaveBeenCalled();
    expect(updateProduct).toHaveBeenCalledWith({
      id: "firestore-1",
      title: "Lana merino",
      category: "lanas",
      description: "Suave",
      price: "1.300,25",
      stock: "20",
      originalStock: "20",
      imageUrl: PHOTO_URL,
      published: false,
    });
    expect(uploadProductImage).not.toHaveBeenCalled();
  });

  it("manda el stock original aparte para que el servidor sepa si se lo tocó", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={product} />);
    await user.clear(screen.getByLabelText("Stock"));
    await user.type(screen.getByLabelText("Stock"), "35");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(updateProduct).toHaveBeenCalled());
    expect(updateProduct).toHaveBeenCalledWith(
      expect.objectContaining({ stock: "35", originalStock: "20" }),
    );
  });

  it("'Quitar foto' lo deja sin foto y 'Deshacer' la recupera", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={product} />);
    await user.click(screen.getByRole("button", { name: "Quitar foto" }));
    expect(screen.getByText(/va a quedar sin foto/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(updateProduct).toHaveBeenCalled());
    expect(updateProduct).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: "" }));

    await user.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(screen.getByAltText("Foto actual del producto")).toBeInTheDocument();
  });

  it("elegir otra foto la sube al guardar y manda su URL en lugar de la actual", async () => {
    const user = userEvent.setup();
    const newUrl = "https://abc.public.blob.vercel-storage.com/products/nueva.png";
    uploadProductImage.mockResolvedValue({ ok: true, url: newUrl });
    render(<ProductForm product={product} />);
    await user.upload(screen.getByLabelText(/^Foto/), photo("otra.png"));
    expect(screen.getByAltText("Vista previa de la foto elegida")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(updateProduct).toHaveBeenCalled());
    expect(uploadProductImage).toHaveBeenCalledTimes(1);
    expect(updateProduct).toHaveBeenCalledWith(expect.objectContaining({ imageUrl: newUrl }));
  });

  it("descartar la foto nueva vuelve a mostrar la actual", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={product} />);
    await user.upload(screen.getByLabelText(/^Foto/), photo("otra.png"));
    await user.click(screen.getByRole("button", { name: "Quitar foto" }));

    expect(screen.queryByAltText("Vista previa de la foto elegida")).not.toBeInTheDocument();
    expect(screen.getByAltText("Foto actual del producto")).toBeInTheDocument();
  });

  it("un producto sin foto no muestra 'Foto actual'", () => {
    render(<ProductForm product={{ ...product, imageUrl: "/images/products/fallback.svg" }} />);
    expect(screen.queryByAltText("Foto actual del producto")).not.toBeInTheDocument();
  });

  it("valida igual que el alta y no envía nada si falta algo", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={product} />);
    await user.clear(screen.getByLabelText("Nombre"));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(screen.getByText("Escribí el nombre del producto.")).toBeInTheDocument();
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it("si el servidor falla conserva los cambios y muestra el mensaje", async () => {
    const user = userEvent.setup();
    render(<ProductForm product={product} />);
    await user.type(screen.getByLabelText("Nombre"), " XL");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("No pudimos guardar los cambios.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Lana merino XL");
  });

  it("un doble clic no envía dos veces", async () => {
    const user = userEvent.setup();
    let finish: (value: unknown) => void = () => undefined;
    updateProduct.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<ProductForm product={product} />);
    await user.dblClick(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(updateProduct).toHaveBeenCalledTimes(1));
    await act(async () => finish({ ok: false, message: "No pudimos guardar los cambios." }));
    expect(updateProduct).toHaveBeenCalledTimes(1);
  });
});
