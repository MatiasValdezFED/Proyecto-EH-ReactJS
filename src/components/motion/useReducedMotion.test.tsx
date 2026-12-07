import { render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockReducedMotion } from "./testing";
import { useReducedMotion } from "./useReducedMotion";

function Probe() {
  return <p>{useReducedMotion() ? "reducido" : "normal"}</p>;
}

describe("useReducedMotion", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("es falso sin preferencia", () => {
    mockReducedMotion(false);
    render(<Probe />);
    expect(screen.getByText("normal")).toBeInTheDocument();
  });

  it("es verdadero con prefers-reduced-motion: reduce", () => {
    mockReducedMotion(true);
    render(<Probe />);
    expect(screen.getByText("reducido")).toBeInTheDocument();
  });

  it("se actualiza si la preferencia cambia con la página abierta", () => {
    const media = mockReducedMotion(false);
    render(<Probe />);

    act(() => media.set(true));
    expect(screen.getByText("reducido")).toBeInTheDocument();

    act(() => media.set(false));
    expect(screen.getByText("normal")).toBeInTheDocument();
  });

  it("sin matchMedia (entorno sin soporte) asume sin preferencia", () => {
    vi.stubGlobal("matchMedia", undefined);
    render(<Probe />);
    expect(screen.getByText("normal")).toBeInTheDocument();
  });
});
