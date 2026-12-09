import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import StoreHours from "./StoreHours";
import StoreStatus from "./StoreStatus";

// Lunes 7 de diciembre de 2026 (hora de Argentina, UTC−3).
const art = (time: string, date = "2026-12-07") => new Date(`${date}T${time}:00-03:00`);

describe("StoreStatus (EH-54)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("muestra 'Abierto ahora' con la hora de cierre dentro del horario", () => {
    vi.setSystemTime(art("10:00"));
    render(<StoreStatus />);

    expect(screen.getByText("Abierto ahora")).toBeInTheDocument();
    expect(screen.getByText("Cierra a las 13:00")).toBeInTheDocument();
  });

  it("muestra 'Cerrado' con la próxima apertura fuera del horario", () => {
    vi.setSystemTime(art("21:00"));
    render(<StoreStatus />);

    expect(screen.getByText("Cerrado")).toBeInTheDocument();
    expect(screen.getByText("Abre mañana a las 9:00")).toBeInTheDocument();
  });

  it("se actualiza solo al pasar el horario de cierre, sin recargar", () => {
    vi.setSystemTime(art("12:59"));
    render(<StoreStatus />);
    expect(screen.getByText("Abierto ahora")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(90_000);
    });

    expect(screen.getByText("Cerrado")).toBeInTheDocument();
    expect(screen.getByText("Abre hoy a las 16:00")).toBeInTheDocument();
  });

  it("en el servidor no escribe ninguna hora (la página se genera en el build y quedaría vieja)", () => {
    vi.setSystemTime(art("10:00"));
    const html = renderToString(<StoreStatus />);

    expect(html).toContain('data-state="pending"');
    expect(html).not.toMatch(/Abierto|Cerrado/);
  });
});

describe("StoreHours (EH-54)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("lista cada grupo de días con sus franjas, tal como las escribe el sitio", () => {
    vi.setSystemTime(art("10:00"));
    render(<StoreHours />);

    expect(screen.getByText("Lunes a viernes")).toBeInTheDocument();
    expect(screen.getByText("9:00 a 13:00 y de 16:00 a 20:00")).toBeInTheDocument();
    expect(screen.getByText("Sábados")).toBeInTheDocument();
    expect(screen.getByText("9:00 a 13:00")).toBeInTheDocument();
    expect(screen.getByText("Domingos y feriados")).toBeInTheDocument();
    expect(screen.getByText("Cerrado")).toBeInTheDocument();
  });

  it("marca solo la fila de hoy con la insignia 'Hoy'", () => {
    vi.setSystemTime(art("10:00")); // lunes
    render(<StoreHours />);

    const hoy = screen.getByText("Hoy");
    expect(hoy.closest("dt")).toHaveTextContent("Lunes a viernes");
    expect(screen.getAllByText("Hoy")).toHaveLength(1);
  });

  it("el sábado marca la fila de los sábados", () => {
    vi.setSystemTime(art("10:00", "2026-12-12"));
    render(<StoreHours />);

    expect(screen.getByText("Hoy").closest("dt")).toHaveTextContent("Sábados");
  });

  it("en el servidor no marca ningún día", () => {
    const html = renderToString(<StoreHours />);

    expect(html).not.toContain("Hoy");
  });
});
