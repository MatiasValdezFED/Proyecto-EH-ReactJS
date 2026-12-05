import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { STORE_INFO, WHATSAPP_URL } from "@/lib/config";
import NosotrosPage, { metadata } from "./page";

describe("NosotrosPage (EH-23)", () => {
  it("muestra la historia, la dirección y los horarios que salen de STORE_INFO", () => {
    render(<NosotrosPage />);

    expect(screen.getByRole("heading", { level: 1, name: "Nosotros" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Nuestra historia" })).toBeInTheDocument();
    expect(screen.getByText(STORE_INFO.address, { exact: false })).toBeInTheDocument();
    for (const { days, time } of STORE_INFO.hours) {
      expect(screen.getByText(days)).toBeInTheDocument();
      expect(screen.getByText(time)).toBeInTheDocument();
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
