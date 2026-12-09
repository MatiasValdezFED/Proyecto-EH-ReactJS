import { existsSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import CategoryGrid from "./CategoryGrid";

describe("CategoryGrid", () => {
  it("muestra una tarjeta por cada categoría de CATEGORIES, en el mismo orden", () => {
    render(<CategoryGrid />);

    const items = screen.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(CATEGORIES.map(({ label }) => label));
  });

  it("cada tarjeta es un solo enlace a su categoría", () => {
    render(<CategoryGrid />);

    for (const { slug, label } of CATEGORIES) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        `/category/${slug}`,
      );
    }
    expect(screen.getAllByRole("link")).toHaveLength(CATEGORIES.length);
  });

  it("la ilustración es decorativa (el enlace ya da el nombre)", () => {
    render(<CategoryGrid />);

    const [first] = screen.getAllByRole("listitem");
    const image = within(first).getByRole("presentation", { hidden: true });
    expect(image).toHaveAttribute("alt", "");
  });

  it("reserva el alto de la ilustración en 4:3, como el SVG, para no mover la página al cargar (EH-55)", () => {
    render(<CategoryGrid />);

    for (const item of screen.getAllByRole("listitem")) {
      const image = within(item).getByRole("presentation", { hidden: true });
      expect(image).toHaveAttribute("width", "160");
      expect(image).toHaveAttribute("height", "120");
    }
  });

  it("cada categoría tiene su ilustración en public/", () => {
    for (const { slug } of CATEGORIES) {
      expect(existsSync(join(process.cwd(), "public", "images", "products", `${slug}.svg`))).toBe(
        true,
      );
    }
  });
});
