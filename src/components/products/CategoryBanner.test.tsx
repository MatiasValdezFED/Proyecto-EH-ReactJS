import { act, render, screen } from "@testing-library/react";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VIDEO_DELAY_MS } from "@/components/home/HeroVideo";
import CategoryBanner from "./CategoryBanner";

describe("CategoryBanner", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("muestra el saludo", () => {
    render(<CategoryBanner greeting="Bienvenidos a Entre Hilos!" />);
    expect(screen.getByText("Bienvenidos a Entre Hilos!")).toBeInTheDocument();
  });

  it("la portada es decorativa y se pide con prioridad: es el LCP, no el video (EH-56)", () => {
    const { container } = render(<CategoryBanner greeting="Hola" />);

    const poster = container.querySelector("img");
    expect(poster).not.toBeNull();
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("fetchpriority", "high");
    expect(
      new URL(poster?.getAttribute("src") ?? "", "http://localhost").searchParams.get("url"),
    ).toBe("/images/hero-poster.jpg");
  });

  it("el video de fondo no se pide con la página (no es el LCP) y es decorativo, mudo y en bucle", async () => {
    const { container } = render(<CategoryBanner greeting="Hola" />);
    expect(container.querySelector("video")).toBeNull();

    await act(() => vi.advanceTimersByTime(VIDEO_DELAY_MS));
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video).toHaveProperty("muted", true);
    expect(video).toHaveProperty("loop", true);
    expect(video).toHaveAttribute("aria-hidden", "true");
    expect(video).toHaveAttribute("tabindex", "-1");
    expect(container.querySelector("source")).toHaveAttribute("src", "/videos/lanas2.mp4");
  });

  it("con prefers-reduced-motion no monta el video y queda el saludo", async () => {
    vi.stubGlobal(
      "matchMedia",
      (query: string) =>
        ({
          matches: query.includes("prefers-reduced-motion: reduce"),
          media: query,
          addEventListener: () => {},
          removeEventListener: () => {},
        }) as unknown as MediaQueryList,
    );
    const { container } = render(<CategoryBanner greeting="Hola" />);

    await act(() => vi.advanceTimersByTime(VIDEO_DELAY_MS * 2));
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByText("Hola")).toBeInTheDocument();
  });

  it("el video de fondo existe en public/, así que llega al build (EH-31)", () => {
    expect(existsSync(join(process.cwd(), "public", "videos", "lanas2.mp4"))).toBe(true);
  });
});
