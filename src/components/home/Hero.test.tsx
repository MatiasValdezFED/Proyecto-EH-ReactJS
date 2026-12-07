import { act, fireEvent, render, screen } from "@testing-library/react";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Hero, { HERO_POSTER, HERO_VIDEO } from "./Hero";
import { VIDEO_DELAY_MS } from "./HeroVideo";

const props = {
  title: "Todo para tus labores",
  subtitle: "Hilos, lanas y más.",
  cta: { href: "#catalogo", label: "Ver catálogo" },
};

describe("Hero", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Deja pasar la espera con la que el video se monta después de la carga. */
  const waitForVideoDelay = () => act(() => vi.advanceTimersByTime(VIDEO_DELAY_MS));

  it("tiene un solo h1 con el titular, el subtítulo y un botón hacia el catálogo", () => {
    render(<Hero {...props} />);

    expect(screen.getByRole("heading", { level: 1, name: "Todo para tus labores" })).toBeVisible();
    expect(screen.getByText("Hilos, lanas y más.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver catálogo" })).toHaveAttribute("href", "#catalogo");
  });

  it("la región se nombra con el titular", () => {
    render(<Hero {...props} />);

    expect(screen.getByRole("region", { name: "Todo para tus labores" })).toBeInTheDocument();
  });

  it("la portada es decorativa y se pide con prioridad (es el LCP)", () => {
    const { container } = render(<Hero {...props} />);

    const poster = container.querySelector("img");
    expect(poster).not.toBeNull();
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("fetchpriority", "high");
    expect(
      new URL(poster?.getAttribute("src") ?? "", "http://localhost").searchParams.get("url"),
    ).toBe(HERO_POSTER);
  });

  it("el video de fondo es decorativo: en silencio, en bucle y fuera del foco", async () => {
    const { container } = render(<Hero {...props} />);

    await waitForVideoDelay();
    const video = container.querySelector("video");
    expect(video).toHaveProperty("muted", true);
    expect(video).toHaveProperty("loop", true);
    expect(video).toHaveProperty("autoplay", true);
    expect(video).toHaveAttribute("aria-hidden", "true");
    expect(video).toHaveAttribute("tabindex", "-1");
    expect(container.querySelector("source")).toHaveAttribute("src", HERO_VIDEO);
  });

  it("el video no se monta con la página: espera a que termine de cargar", async () => {
    const readyState = vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
    const { container } = render(<Hero {...props} />);

    expect(container.querySelector("video")).toBeNull();

    // Cargada la página, todavía espera un rato: no compite con el LCP.
    readyState.mockReturnValue("complete");
    await act(() => window.dispatchEvent(new Event("load")));
    await act(() => vi.advanceTimersByTime(VIDEO_DELAY_MS - 1));
    expect(container.querySelector("video")).toBeNull();
    await act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector("video")).not.toBeNull();
    readyState.mockRestore();
  });

  it("con movimiento reducido no carga el video: queda la portada", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const { container } = render(<Hero {...props} />);

    await waitForVideoDelay();
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("img")).not.toBeNull();
  });

  it("el video aparece con un fundido cuando empieza a reproducirse", async () => {
    const { container } = render(<Hero {...props} />);
    await waitForVideoDelay();
    const video = container.querySelector("video");
    expect(video).toHaveAttribute("data-playing", "false");

    fireEvent.playing(video as HTMLVideoElement);

    expect(video).toHaveAttribute("data-playing", "true");
  });

  it("la portada y el video existen en public/, así que llegan al build (EH-31)", () => {
    for (const file of [HERO_POSTER, HERO_VIDEO]) {
      expect(existsSync(join(process.cwd(), "public", file))).toBe(true);
    }
  });
});
