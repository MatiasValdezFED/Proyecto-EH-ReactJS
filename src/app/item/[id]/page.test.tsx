import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CartProvider from "@/components/cart/CartProvider";
import { getProductById, getRelatedProducts } from "@/lib/products";
import ItemNotFound from "./not-found";
import ItemPage, { generateMetadata } from "./page";

// `notFound()` de Next interrumpe el render lanzando un error; se simula igual.
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("@/lib/products", () => ({ getProductById: vi.fn(), getRelatedProducts: vi.fn() }));
// El detalle solo necesita el producto: el cliente del carrito no forma parte de esta prueba.
vi.mock("@/components/products/AddToCart", () => ({ default: () => null }));

import { notFound } from "next/navigation";

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe("ItemPage", () => {
  beforeEach(() => {
    vi.mocked(notFound).mockClear();
    vi.mocked(getProductById).mockReset();
    vi.mocked(getRelatedProducts).mockReset().mockResolvedValue([]);
  });

  it("llama a notFound() cuando el producto no existe", async () => {
    vi.mocked(getProductById).mockResolvedValue(null);

    await expect(ItemPage(params("no-existe"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getProductById).toHaveBeenCalledWith("no-existe");
    expect(notFound).toHaveBeenCalledOnce();
  });

  it("no llama a notFound() cuando el producto existe", async () => {
    vi.mocked(getProductById).mockResolvedValue({
      id: "lana",
      title: "Lana fina 2-7",
      description: "Lana x 100 g",
      priceCents: 120000,
      stock: 3,
      imageUrl: "/images/logo.jpg",
      category: "lanas",
    });

    render(await ItemPage(params("lana")));
    expect(notFound).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Lana fina 2-7" })).toBeInTheDocument();
  });

  describe("detalle (EH-52)", () => {
    const lana = {
      id: "lana",
      title: "Lana fina 2-7",
      description: "Lana x 100 g",
      priceCents: 120000,
      stock: 3,
      imageUrl: "/images/products/lanas.svg",
      category: "lanas" as const,
    };
    const otra = { ...lana, id: "otra", title: "Lana gruesa" };

    it("con un producto inexistente no pide los relacionados", async () => {
      vi.mocked(getProductById).mockResolvedValue(null);

      await expect(ItemPage(params("no-existe"))).rejects.toThrow("NEXT_NOT_FOUND");

      expect(getRelatedProducts).not.toHaveBeenCalled();
    });

    it("pide los relacionados del producto y los muestra bajo un h2", async () => {
      vi.mocked(getProductById).mockResolvedValue(lana);
      vi.mocked(getRelatedProducts).mockResolvedValue([otra]);

      render(await ItemPage(params("lana")), { wrapper: CartProvider });

      expect(getRelatedProducts).toHaveBeenCalledWith(lana);
      expect(
        screen.getByRole("heading", { level: 2, name: "También te puede interesar" }),
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 3, name: "Lana gruesa" })).toBeInTheDocument();
    });

    it("sin relacionados no muestra la sección", async () => {
      vi.mocked(getProductById).mockResolvedValue(lana);

      render(await ItemPage(params("lana")));

      expect(screen.queryByRole("heading", { name: "También te puede interesar" })).toBeNull();
    });

    it("muestra las migas, el precio y el indicador de stock", async () => {
      vi.mocked(getProductById).mockResolvedValue(lana);

      render(await ItemPage(params("lana")));

      expect(screen.getByRole("link", { name: "Lanas" })).toHaveAttribute(
        "href",
        "/category/lanas",
      );
      expect(screen.getByRole("heading", { level: 1, name: "Lana fina 2-7" })).toBeInTheDocument();
      expect(screen.getByText(/1\.200,00/)).toBeInTheDocument();
      expect(screen.getByText("Últimas unidades")).toBeInTheDocument();
    });
  });
});

describe("ItemNotFound", () => {
  it("muestra el mensaje y un link al catálogo", () => {
    render(<ItemNotFound />);
    expect(
      screen.getByText("Este producto no existe o ya no está disponible."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver el catálogo completo" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  describe("generateMetadata (EH-37)", () => {
    const product = {
      id: "lana",
      title: "Lana fina 2-7",
      description: "Lana de buena calidad. ".repeat(20),
      priceCents: 120000,
      stock: 3,
      imageUrl: "/images/products/lanas.svg",
      category: "lanas" as const,
    };

    it("usa el título del producto, la descripción recortada a 160 caracteres y su imagen", async () => {
      vi.mocked(getProductById).mockResolvedValue({ ...product, imageUrl: "/images/lana.jpg" });

      const metadata = await generateMetadata(params("lana"));

      expect(metadata.title).toBe("Lana fina 2-7");
      expect(typeof metadata.description).toBe("string");
      expect((metadata.description as string).length).toBeLessThanOrEqual(160);
      expect(metadata.openGraph?.images).toEqual(["/images/lana.jpg"]);
      expect(metadata.openGraph?.title).toBe("Lana fina 2-7");
    });

    it("si la imagen del producto es un SVG usa la imagen de marca para la vista previa", async () => {
      vi.mocked(getProductById).mockResolvedValue(product);

      const metadata = await generateMetadata(params("lana"));

      expect(metadata.openGraph?.images).toEqual(["/opengraph-image.png"]);
    });

    it("con un producto inexistente devuelve un título genérico y no rompe", async () => {
      vi.mocked(getProductById).mockResolvedValue(null);

      const metadata = await generateMetadata(params("no-existe"));

      expect(metadata.title).toBe("Producto no encontrado");
      expect(notFound).not.toHaveBeenCalled();
    });
  });
});
