import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CheckoutSuccessPage from "./page";

// `redirect()` de Next interrumpe el render lanzando un error; se simula igual.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

describe("CheckoutSuccessPage", () => {
  beforeEach(() => vi.clearAllMocks());

  it("muestra el agradecimiento y el número de orden", async () => {
    render(await CheckoutSuccessPage({ searchParams: Promise.resolve({ order: "abc-123" }) }));

    expect(screen.getByRole("heading", { name: "¡Gracias por tu compra!" })).toBeInTheDocument();
    expect(screen.getByText("abc-123")).toBeInTheDocument();
  });

  it("sin número de orden vuelve al catálogo", async () => {
    await expect(CheckoutSuccessPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "NEXT_REDIRECT:/",
    );
  });
});
