import { render, screen } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Reveal from "./Reveal";
import { mockElementPosition, mockIntersectionObserver, mockReducedMotion } from "./testing";

const BELOW_THE_FOLD = [window.innerHeight + 400, window.innerHeight + 600] as const;
const IN_VIEW = [100, 300] as const;

describe("Reveal", () => {
  beforeEach(() => {
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renderiza su contenido y respeta etiqueta, clase y atributos", () => {
    mockIntersectionObserver();
    render(
      <Reveal as="section" className="extra" aria-label="Novedades">
        <p>Hilos nuevos</p>
      </Reveal>,
    );

    const section = screen.getByRole("region", { name: "Novedades" });
    expect(section.tagName).toBe("SECTION");
    expect(section).toHaveClass("extra");
    expect(screen.getByText("Hilos nuevos")).toBeInTheDocument();
  });

  it("lo que está debajo de la pantalla se oculta y aparece al entrar al viewport", () => {
    const observer = mockIntersectionObserver();
    mockElementPosition(...BELOW_THE_FOLD);
    render(<Reveal data-testid="r">Contenido</Reveal>);
    const element = screen.getByTestId("r");

    expect(element).toHaveAttribute("data-reveal", "hidden");

    act(() => observer.intersect());
    expect(element).toHaveAttribute("data-reveal", "shown");
  });

  it("aparece una sola vez: deja de observar y no vuelve a ocultarse", () => {
    const observer = mockIntersectionObserver();
    mockElementPosition(...BELOW_THE_FOLD);
    render(<Reveal data-testid="r">Contenido</Reveal>);

    act(() => observer.intersect());
    expect(observer.records[0].disconnected).toBe(true);

    act(() => observer.intersect(0, false));
    expect(screen.getByTestId("r")).toHaveAttribute("data-reveal", "shown");
  });

  it("no se oculta nada de lo que ya se ve al cargar (no retrasa el LCP)", () => {
    const observer = mockIntersectionObserver();
    mockElementPosition(...IN_VIEW);
    render(<Reveal data-testid="r">Contenido</Reveal>);

    expect(screen.getByTestId("r")).not.toHaveAttribute("data-reveal");
    expect(observer.records).toHaveLength(0);
  });

  it("con prefers-reduced-motion: reduce no anima nada: no oculta ni observa", () => {
    mockReducedMotion(true);
    const observer = mockIntersectionObserver();
    mockElementPosition(...BELOW_THE_FOLD);
    render(<Reveal data-testid="r">Contenido</Reveal>);

    expect(screen.getByTestId("r")).not.toHaveAttribute("data-reveal");
    expect(observer.records).toHaveLength(0);
  });

  it("si la persona activa el movimiento reducido con la página abierta, muestra todo", () => {
    const media = mockReducedMotion(false);
    mockIntersectionObserver();
    mockElementPosition(...BELOW_THE_FOLD);
    render(<Reveal data-testid="r">Contenido</Reveal>);
    expect(screen.getByTestId("r")).toHaveAttribute("data-reveal", "hidden");

    act(() => media.set(true));
    expect(screen.getByTestId("r")).not.toHaveAttribute("data-reveal");
  });

  it("sin IntersectionObserver (navegador viejo) el contenido queda visible", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    mockElementPosition(...BELOW_THE_FOLD);
    render(<Reveal data-testid="r">Contenido</Reveal>);

    expect(screen.getByTestId("r")).not.toHaveAttribute("data-reveal");
  });

  it("expone la dirección y la espera como atributo y variable CSS", () => {
    mockIntersectionObserver();
    render(
      <Reveal data-testid="r" direction="left" delay={120} style={{ marginTop: "8px" }}>
        Contenido
      </Reveal>,
    );
    const element = screen.getByTestId("r");

    expect(element).toHaveAttribute("data-direction", "left");
    expect(element.style.getPropertyValue("--reveal-delay")).toBe("120ms");
    expect(element).toHaveStyle({ marginTop: "8px" });
  });

  it("por defecto viene de abajo y no define espera", () => {
    mockIntersectionObserver();
    render(<Reveal data-testid="r">Contenido</Reveal>);
    const element = screen.getByTestId("r");

    expect(element).toHaveAttribute("data-direction", "up");
    expect(element.style.getPropertyValue("--reveal-delay")).toBe("");
  });

  it("desconecta el observador al desmontarse", () => {
    const observer = mockIntersectionObserver();
    mockElementPosition(...BELOW_THE_FOLD);
    const { unmount } = render(<Reveal>Contenido</Reveal>);

    unmount();
    expect(observer.records[0].disconnected).toBe(true);
  });
});
