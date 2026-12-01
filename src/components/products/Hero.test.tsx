import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Hero from "./Hero";

describe("Hero", () => {
  it("muestra el saludo", () => {
    render(<Hero greeting="Bienvenidos a Entre Hilos!" />);
    expect(screen.getByText("Bienvenidos a Entre Hilos!")).toBeInTheDocument();
  });

  it("reproduce el video de fondo en silencio y en bucle", () => {
    const { container } = render(<Hero greeting="Hola" />);
    const video = container.querySelector("video");
    expect(video).not.toBeNull();
    expect(video).toHaveProperty("muted", true);
    expect(video).toHaveProperty("loop", true);
    expect(video).toHaveProperty("autoplay", true);
    expect(container.querySelector("source")).toHaveAttribute("src", "/videos/lanas2.mp4");
  });
});
