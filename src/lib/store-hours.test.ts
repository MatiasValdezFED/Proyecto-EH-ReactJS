import { describe, expect, it } from "vitest";
import { STORE_INFO } from "./config";
import { formatRanges, getHoursForDay, getStoreClock, getStoreStatus } from "./store-hours";

/** Instante a partir de una hora de Argentina (UTC−3): `art("2026-12-07", "10:00")`. */
const art = (date: string, time: string) => new Date(`${date}T${time}:00-03:00`);

// 7 de diciembre de 2026: lunes. Lunes a viernes 9–13 y 16–20; sábados 9–13; domingos cerrado.
describe("formatRanges", () => {
  it("escribe las franjas como en el sitio y 'Cerrado' si no hay ninguna", () => {
    expect(
      formatRanges([
        { start: "09:00", end: "13:00" },
        { start: "16:00", end: "20:00" },
      ]),
    ).toBe("9:00 a 13:00 y de 16:00 a 20:00");
    expect(formatRanges([{ start: "09:00", end: "13:00" }])).toBe("9:00 a 13:00");
    expect(formatRanges([])).toBe("Cerrado");
  });
});

describe("getStoreClock", () => {
  it("usa la zona horaria de Argentina, no la de la máquina ni UTC", () => {
    // 02:00 UTC del martes 8 todavía es lunes 7 a las 23:00 en Argentina.
    expect(getStoreClock(new Date("2026-12-08T02:00:00Z"))).toEqual({
      day: 1,
      date: "2026-12-07",
      minutes: 23 * 60,
    });
  });
});

describe("getHoursForDay", () => {
  it("devuelve el grupo de cada día de la semana", () => {
    expect(getHoursForDay(3)?.label).toBe("Lunes a viernes");
    expect(getHoursForDay(6)?.label).toBe("Sábados");
    expect(getHoursForDay(0)?.ranges).toEqual([]);
  });
});

describe("getStoreStatus", () => {
  it("abierto en la franja de la mañana, con la hora de cierre", () => {
    expect(getStoreStatus(art("2026-12-07", "10:00"))).toEqual({
      open: true,
      label: "Abierto ahora",
      detail: "Cierra a las 13:00",
    });
  });

  it("la apertura cuenta y el cierre no: 9:00 abierto, 13:00 cerrado", () => {
    expect(getStoreStatus(art("2026-12-07", "09:00")).open).toBe(true);
    expect(getStoreStatus(art("2026-12-07", "12:59")).open).toBe(true);
    expect(getStoreStatus(art("2026-12-07", "13:00")).open).toBe(false);
  });

  it("al mediodía (entre franjas) está cerrado y abre hoy a la tarde", () => {
    expect(getStoreStatus(art("2026-12-07", "14:00"))).toEqual({
      open: false,
      label: "Cerrado",
      detail: "Abre hoy a las 16:00",
    });
  });

  it("abierto a la tarde y cerrado al pasar las 20:00", () => {
    expect(getStoreStatus(art("2026-12-07", "19:30")).detail).toBe("Cierra a las 20:00");
    expect(getStoreStatus(art("2026-12-07", "20:00"))).toEqual({
      open: false,
      label: "Cerrado",
      detail: "Abre mañana a las 9:00",
    });
  });

  it("antes de abrir muestra la apertura de hoy", () => {
    expect(getStoreStatus(art("2026-12-07", "07:30")).detail).toBe("Abre hoy a las 9:00");
  });

  it("el viernes a la noche abre mañana (sábado) y el sábado a la tarde abre el lunes", () => {
    expect(getStoreStatus(art("2026-12-11", "21:00")).detail).toBe("Abre mañana a las 9:00");
    expect(getStoreStatus(art("2026-12-12", "14:00")).detail).toBe("Abre el lunes a las 9:00");
  });

  it("los domingos está cerrado todo el día y abre el lunes", () => {
    expect(getStoreStatus(art("2026-12-13", "11:00"))).toEqual({
      open: false,
      label: "Cerrado",
      detail: "Abre mañana a las 9:00",
    });
  });

  it("un día de `closedDates` está cerrado aunque el horario semanal diga que abre", () => {
    // Viernes 25 de diciembre de 2026 (feriado cargado en STORE_INFO).
    expect(STORE_INFO.closedDates).toContain("2026-12-25");
    expect(getStoreStatus(art("2026-12-25", "10:00"))).toEqual({
      open: false,
      label: "Cerrado",
      detail: "Abre mañana a las 9:00",
    });
  });

  it("si el día siguiente también está cerrado, busca el próximo día que abre", () => {
    const status = getStoreStatus(art("2026-12-24", "21:00"), {
      closedDates: ["2026-12-25", "2026-12-26"],
    });
    expect(status.detail).toBe("Abre el lunes a las 9:00");
  });

  it("sin ninguna apertura en la semana devuelve solo 'Cerrado'", () => {
    expect(getStoreStatus(art("2026-12-07", "10:00"), { hours: [] })).toEqual({
      open: false,
      label: "Cerrado",
      detail: "",
    });
  });
});
