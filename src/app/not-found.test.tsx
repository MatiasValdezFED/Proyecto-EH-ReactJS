import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import NotFound, { metadata } from "./not-found";

describe("NotFound (EH-23)", () => {
  it("muestra el mensaje y un enlace para volver al inicio", () => {
    render(<NotFound />);

    expect(screen.getByRole("heading", { name: "No encontramos esta página" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al inicio" }).getAttribute("href")).toBe("/");
  });

  it("ofrece un enlace a cada categoría, tomadas de CATEGORIES", () => {
    render(<NotFound />);

    const nav = screen.getByRole("navigation", { name: "Categorías" });
    for (const { slug, label } of CATEGORIES) {
      expect(within(nav).getByRole("link", { name: label }).getAttribute("href")).toBe(
        `/category/${slug}`,
      );
    }
  });

  it("tiene un título propio", () => {
    expect(metadata.title).toBe("Página no encontrada");
  });
});
