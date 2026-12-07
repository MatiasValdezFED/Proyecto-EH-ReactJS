import { render, screen, within } from "@testing-library/react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Stagger, { STAGGER_MAX_STEPS } from "./Stagger";
import { mockElementPosition, mockIntersectionObserver, mockReducedMotion } from "./testing";

describe("Stagger", () => {
  beforeEach(() => {
    mockReducedMotion(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("envuelve a cada hijo en el elemento indicado y descarta los vacíos", () => {
    mockIntersectionObserver();
    render(
      <Stagger as="ul" itemAs="li" aria-label="Categorías">
        <span>Botones</span>
        {null}
        {false}
        <span>Cintas</span>
      </Stagger>,
    );

    const list = screen.getByRole("list", { name: "Categorías" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Botones");
    expect(items[1]).toHaveTextContent("Cintas");
  });

  it("numera a los hijos para escalonar su espera y la acota en listas largas", () => {
    mockIntersectionObserver();
    const total = STAGGER_MAX_STEPS + 4;
    const { container } = render(
      <Stagger step={80}>
        {Array.from({ length: total }, (_, i) => (
          <p key={i}>Producto {i}</p>
        ))}
      </Stagger>,
    );
    const root = container.firstElementChild as HTMLElement;
    const items = Array.from(root.children) as HTMLElement[];

    expect(root.style.getPropertyValue("--stagger-step")).toBe("80ms");
    expect(items[0].style.getPropertyValue("--stagger-index")).toBe("0");
    expect(items[3].style.getPropertyValue("--stagger-index")).toBe("3");
    expect(items[total - 1].style.getPropertyValue("--stagger-index")).toBe(
      String(STAGGER_MAX_STEPS),
    );
  });

  it("se oculta debajo de la pantalla y aparece junto al entrar al viewport", () => {
    const observer = mockIntersectionObserver();
    mockElementPosition(window.innerHeight + 200, window.innerHeight + 500);
    const { container } = render(
      <Stagger>
        <p>Uno</p>
        <p>Dos</p>
      </Stagger>,
    );
    const root = container.firstElementChild as HTMLElement;

    expect(root).toHaveAttribute("data-reveal", "hidden");
    act(() => observer.intersect());
    expect(root).toHaveAttribute("data-reveal", "shown");
  });

  it("con prefers-reduced-motion: reduce no anima nada", () => {
    mockReducedMotion(true);
    const observer = mockIntersectionObserver();
    mockElementPosition(window.innerHeight + 200, window.innerHeight + 500);
    const { container } = render(
      <Stagger>
        <p>Uno</p>
      </Stagger>,
    );

    expect(container.firstElementChild).not.toHaveAttribute("data-reveal");
    expect(observer.records).toHaveLength(0);
  });
});
