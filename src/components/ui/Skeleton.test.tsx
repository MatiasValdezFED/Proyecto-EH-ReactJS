import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Skeleton from "./Skeleton";

describe("Skeleton", () => {
  it("es decorativo: está oculto a los lectores de pantalla", () => {
    const { container } = render(<Skeleton />);
    const skeleton = container.firstElementChild;

    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton).toHaveAttribute("data-shape", "text");
  });

  it.each(["text", "rect", "circle"] as const)("acepta la forma %s", (shape) => {
    const { container } = render(<Skeleton shape={shape} />);

    expect(container.firstElementChild).toHaveAttribute("data-shape", shape);
  });

  it("aplica ancho y alto: números en px y medidas CSS tal cual", () => {
    const { container, rerender } = render(<Skeleton width={120} height={24} />);
    expect(container.firstElementChild).toHaveStyle({ width: "120px", height: "24px" });

    rerender(<Skeleton width="60%" height="50%" />);
    expect(container.firstElementChild).toHaveStyle({ width: "60%", height: "50%" });
  });

  it("conserva un style y una clase propios", () => {
    const { container } = render(<Skeleton className="extra" style={{ marginTop: "8px" }} />);
    const skeleton = container.firstElementChild;

    expect(skeleton).toHaveClass("extra");
    expect(skeleton).toHaveStyle({ marginTop: "8px" });
  });
});
