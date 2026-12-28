import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPublishedProductsByIds } from "@/lib/products";
import { getCartAvailability } from "./actions";

// El setup global reemplaza la acción; acá se prueba la real.
vi.unmock("@/app/cart/actions");
vi.mock("@/lib/products", () => ({ getPublishedProductsByIds: vi.fn() }));

const lana = {
  id: "lana",
  title: "Lana fina",
  description: "Ovillo",
  priceCents: 120000,
  stock: 3,
  imageUrl: "/images/products/lana.svg",
  category: "lanas" as const,
};

describe("getCartAvailability", () => {
  beforeEach(() => {
    vi.mocked(getPublishedProductsByIds).mockReset().mockResolvedValue([lana]);
  });

  it("consulta una sola vez y marca como no disponible lo que no vuelve", async () => {
    const result = await getCartAvailability([
      { productId: "lana" },
      { productId: "no-existe" },
      { productId: "lana" },
    ]);

    expect(getPublishedProductsByIds).toHaveBeenCalledExactlyOnceWith(["lana", "no-existe"]);
    expect(result).toEqual({
      ok: true,
      products: {
        lana: {
          status: "available",
          title: "Lana fina",
          priceCents: 120000,
          stock: 3,
          imageUrl: "/images/products/lana.svg",
        },
        "no-existe": { status: "unavailable" },
      },
    });
  });

  it.each([
    ["algo que no es una lista", "lana"],
    ["un ítem sin id", [{}]],
    ["un id vacío", [{ productId: "" }]],
    ["más ítems que el máximo del carrito", Array(201).fill({ productId: "lana" })],
  ])("rechaza %s sin consultar la base", async (_caso, input) => {
    expect(await getCartAvailability(input)).toEqual({ ok: false });
    expect(getPublishedProductsByIds).not.toHaveBeenCalled();
  });

  it("si la base falla responde sin detalles", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(getPublishedProductsByIds).mockRejectedValue(new Error("boom"));

    expect(await getCartAvailability([{ productId: "lana" }])).toEqual({ ok: false });
  });
});
