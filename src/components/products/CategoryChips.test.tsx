import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import CategoryChips from "./CategoryChips";

describe("CategoryChips (EH-51)", () => {
  it("lista 'Todas' y una categoría por cada slug de CATEGORIES, como enlaces", () => {
    render(<CategoryChips />);

    const nav = screen.getByRole("navigation", { name: "Categorías" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Todas",
      ...CATEGORIES.map(({ label }) => label),
    ]);
    expect(within(nav).getByRole("link", { name: "Todas" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Lanas" })).toHaveAttribute(
      "href",
      "/category/lanas",
    );
  });

  it("sin categoría activa marca 'Todas' como la página actual", () => {
    render(<CategoryChips />);

    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Lanas" })).not.toHaveAttribute("aria-current");
  });

  it("con una categoría activa marca solo esa", () => {
    render(<CategoryChips active="hilos" />);

    expect(screen.getByRole("link", { name: "Hilos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Todas" })).not.toHaveAttribute("aria-current");
  });

  it("conserva la búsqueda y el orden de la URL en los enlaces", () => {
    render(<CategoryChips active="hilos" query="rojo" sort="price-asc" />);

    expect(screen.getByRole("link", { name: "Todas" })).toHaveAttribute(
      "href",
      "/?q=rojo&sort=price-asc",
    );
    expect(screen.getByRole("link", { name: "Lanas" })).toHaveAttribute(
      "href",
      "/category/lanas?q=rojo&sort=price-asc",
    );
  });
});
