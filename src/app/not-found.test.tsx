import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import { MOTION_DECLARATION, NO_PREFERENCE, readCss, withoutMedia } from "@/test/css";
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

describe("NotFound: ilustración (EH-54)", () => {
  it("la ilustración del hilo es decorativa: oculta a lectores de pantalla y sin foco", () => {
    const { container } = render(<NotFound />);

    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("muestra el código 404 y un solo h1", () => {
    render(<NotFound />);

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  // jsdom no aplica CSS: se lee el archivo (criterio de EH-54: con movimiento reducido queda estática).
  it("toda animación vive en `prefers-reduced-motion: no-preference` y el hilo queda completo sin ella", () => {
    const css = readCss("app", "not-found.module.css");
    // Los `@keyframes` solo describen un movimiento: no lo ejecutan hasta que una regla los usa.
    const outside = withoutMedia(withoutMedia(css, NO_PREFERENCE), "@keyframes");

    expect(css).toMatch(/animation:\s*draw-thread/);
    expect(outside).not.toMatch(MOTION_DECLARATION);
    // Sin la media query el trazo no parte "sin dibujar": no hay dasharray ni dashoffset.
    expect(outside).not.toMatch(/stroke-dash(array|offset)/);
  });
});
