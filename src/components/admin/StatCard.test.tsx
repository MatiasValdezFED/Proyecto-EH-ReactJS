import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import StatCard from "./StatCard";

const renderCard = (props: React.ComponentProps<typeof StatCard>) =>
  render(
    <ul>
      <StatCard {...props} />
    </ul>,
  );

describe("StatCard (EH-68)", () => {
  it("muestra el número, la etiqueta y la nota", () => {
    renderCard({ label: "Publicados", value: 7, note: "Se ven en la tienda" });
    const item = screen.getByRole("listitem");
    expect(item).toHaveTextContent("7");
    expect(item).toHaveTextContent("Publicados");
    expect(item).toHaveTextContent("Se ven en la tienda");
  });

  it("muestra el cero como cero", () => {
    renderCard({ label: "Agotados", value: 0 });
    expect(screen.getByRole("listitem")).toHaveTextContent("0");
  });

  it("registra el tono para destacar lo que hay que atender", () => {
    renderCard({ label: "Agotados", value: 2, tone: "error" });
    expect(screen.getByText("2")).toHaveAttribute("data-tone", "error");
  });
});
