import { render, screen } from "@testing-library/react";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import CategoryBanner from "./CategoryBanner";

describe("CategoryBanner", () => {
  it("muestra el saludo", () => {
    render(<CategoryBanner greeting="Bienvenidos a Entre Hilos!" />);
    expect(screen.getByText("Bienvenidos a Entre Hilos!")).toBeInTheDocument();
  });

  it("reproduce el video de fondo en silencio y en bucle", () => {
    const { container } = render(<CategoryBanner greeting="Hola" />);
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video).toHaveProperty("muted", true);
    expect(video).toHaveProperty("loop", true);
    expect(video).toHaveProperty("autoplay", true);
    expect(container.querySelector("source")).toHaveAttribute("src", "/videos/lanas2.mp4");
  });

  it("el video de fondo existe en public/, así que llega al build (EH-31)", () => {
    expect(existsSync(join(process.cwd(), "public", "videos", "lanas2.mp4"))).toBe(true);
  });
});
