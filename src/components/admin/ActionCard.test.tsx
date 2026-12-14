import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ActionCard from "./ActionCard";

const wrap = (node: React.ReactNode) => render(<ul>{node}</ul>);

describe("ActionCard (EH-68)", () => {
  it("con href es un enlace que muestra título y texto", () => {
    wrap(
      <ActionCard
        title="Ver mis productos"
        text="Mirá todo."
        icon={<i />}
        href="/admin/productos"
      />,
    );
    const link = screen.getByRole("link", { name: /Ver mis productos/ });
    expect(link).toHaveAttribute("href", "/admin/productos");
    expect(link).toHaveTextContent("Mirá todo.");
    expect(screen.queryByText("Próximamente")).not.toBeInTheDocument();
  });

  it("sin href no es un enlace (no lleva a una página que no existe) y dice 'Próximamente'", () => {
    wrap(<ActionCard title="Cargar producto" text="Sumá uno nuevo." icon={<i />} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Cargar producto")).toBeVisible();
    expect(screen.getByText("Próximamente")).toBeVisible();
  });
});
