import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import { MOTION_DECLARATION, readCss } from "@/test/css";
import Footer from "./Footer";

describe("Footer (EH-23, EH-54)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T10:00:00-03:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("muestra el nombre del local", () => {
    render(<Footer />);

    expect(screen.getByText("Entre Hilos Mercería")).toBeInTheDocument();
  });

  it("enlaza a Nosotros y a cada categoría, tomadas de CATEGORIES", () => {
    render(<Footer />);

    const nav = screen.getByRole("navigation", { name: "Pie de página" });
    expect(within(nav).getByRole("link", { name: "Nosotros" })).toHaveAttribute(
      "href",
      "/nosotros",
    );
    for (const { slug, label } of CATEGORIES) {
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute(
        "href",
        `/category/${slug}`,
      );
    }
  });

  it("el botón de WhatsApp abre el chat del local en una pestaña nueva", () => {
    render(<Footer />);

    const link = screen.getByRole("link", { name: "Escribinos por WhatsApp" });
    expect(link).toHaveAttribute("href", WHATSAPP_URL);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("el contacto sale de STORE_INFO: dirección y email con mailto", () => {
    render(<Footer />);

    expect(screen.getByText(STORE_INFO.address, { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: STORE_INFO.email })).toHaveAttribute(
      "href",
      `mailto:${STORE_INFO.email}`,
    );
  });

  it("muestra los horarios y si el local está abierto ahora", () => {
    render(<Footer />);

    expect(screen.getByRole("heading", { name: "Horarios" })).toBeInTheDocument();
    expect(screen.getByText("Lunes a viernes")).toBeInTheDocument();
    expect(screen.getByText("Abierto ahora")).toBeInTheDocument();
  });

  it("los títulos de columna son h2 (el pie no rompe el orden de encabezados)", () => {
    render(<Footer />);

    const titles = screen.getAllByRole("heading").map((heading) => heading.textContent);
    expect(titles).toEqual(["Tienda", "Contacto", "Horarios"]);
  });

  it("el CSS del footer no anima nada", () => {
    expect(readCss("components", "layout", "Footer.module.css")).not.toMatch(MOTION_DECLARATION);
  });

  it("enlaza la política de privacidad (EH-66)", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: "Política de privacidad" })).toHaveAttribute(
      "href",
      "/privacidad",
    );
  });
});
