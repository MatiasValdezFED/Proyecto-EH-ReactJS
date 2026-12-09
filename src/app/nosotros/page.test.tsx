import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CATEGORIES } from "@/lib/categories";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import { formatRanges } from "@/lib/store-hours";
import { MOTION_DECLARATION, readCss } from "@/test/css";
import NosotrosPage, { metadata } from "./page";

describe("NosotrosPage (EH-23)", () => {
  it("muestra la historia, la dirección y los horarios que salen de STORE_INFO", () => {
    render(<NosotrosPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Nosotros" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nuestra historia" })).toBeInTheDocument();
    expect(screen.getByText(STORE_INFO.address, { exact: false })).toBeInTheDocument();
    for (const { label, ranges } of STORE_INFO.hours) {
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getAllByText(formatRanges(ranges)).length).toBeGreaterThan(0);
    }
  });

  it("el mapa es un iframe con título y carga diferida", () => {
    render(<NosotrosPage />);

    const map = screen.getByTitle("Mapa con la ubicación de Entre Hilos");
    expect(map.tagName).toBe("IFRAME");
    expect(map.getAttribute("loading")).toBe("lazy");
    expect(map.getAttribute("src")).toBe(STORE_INFO.mapsEmbedUrl);
  });

  it("tiene un botón de WhatsApp que abre el chat del local", () => {
    render(<NosotrosPage />);

    const button = screen.getByRole("link", { name: "Escribinos por WhatsApp" });
    expect(button.getAttribute("href")).toBe(WHATSAPP_URL);
    expect(button.getAttribute("rel")).toContain("noopener");
  });

  it("define un título propio para la pestaña y la vista previa", () => {
    expect(metadata.title).toBe("Nosotros");
    expect(metadata.description).toBeTruthy();
  });
});

describe("NosotrosPage: diseño editorial (EH-54)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-07T10:00:00-03:00"));
  });
  afterEach(() => vi.useRealTimers());

  it("tiene un solo h1 y las secciones con nombre accesible", () => {
    render(<NosotrosPage />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Nuestra historia" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Dónde estamos" })).toBeInTheDocument();
  });

  it("ofrece un enlace a cada categoría, tomadas de CATEGORIES", () => {
    render(<NosotrosPage />);

    const historia = screen.getByRole("region", { name: "Nuestra historia" });
    for (const { slug, label } of CATEGORIES) {
      expect(within(historia).getByRole("link", { name: label })).toHaveAttribute(
        "href",
        `/category/${slug}`,
      );
    }
  });

  it("indica si el local está abierto ahora y marca el día de hoy en los horarios", () => {
    render(<NosotrosPage />);

    const donde = screen.getByRole("region", { name: "Dónde estamos" });
    expect(within(donde).getByText("Abierto ahora")).toBeInTheDocument();
    expect(within(donde).getByText("Cierra a las 13:00")).toBeInTheDocument();
    expect(within(donde).getByText("Hoy").closest("dt")).toHaveTextContent("Lunes a viernes");
  });

  it("fuera del horario avisa que está cerrado y cuándo abre", () => {
    vi.setSystemTime(new Date("2026-12-13T11:00:00-03:00")); // domingo
    render(<NosotrosPage />);

    expect(screen.getByText("Cerrado", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByText("Abre mañana a las 9:00")).toBeInTheDocument();
  });

  it("el estado se actualiza solo, sin recargar la página", () => {
    vi.setSystemTime(new Date("2026-12-07T12:59:00-03:00"));
    render(<NosotrosPage />);
    expect(screen.getByText("Abierto ahora")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(90_000);
    });

    expect(screen.getByText("Abre hoy a las 16:00")).toBeInTheDocument();
  });

  it("el CSS de la página no declara animaciones propias (las apariciones son de Reveal)", () => {
    expect(readCss("app", "nosotros", "page.module.css")).not.toMatch(MOTION_DECLARATION);
  });
});
