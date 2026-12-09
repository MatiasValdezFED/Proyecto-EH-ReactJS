import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD, STORE_INFO } from "./config";

describe("STORE_INFO (EH-23)", () => {
  it("tiene dirección, horarios y un mapa embebido de Google Maps", () => {
    expect(STORE_INFO.address).toBeTruthy();
    expect(STORE_INFO.hours.length).toBeGreaterThan(0);
    expect(STORE_INFO.hours.every(({ label }) => label)).toBe(true);

    const url = new URL(STORE_INFO.mapsEmbedUrl);
    expect(url.protocol).toBe("https:");
    expect(url.hostname).toBe("www.google.com");
    expect(url.searchParams.get("output")).toBe("embed");
  });
});

describe("STORE_INFO.hours (EH-54)", () => {
  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

  it("cada día de la semana (0 a 6) está en un solo grupo", () => {
    const days = STORE_INFO.hours.flatMap((group) => [...group.days]).sort();
    expect(days).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("las franjas son HH:MM válidas, ordenadas y sin superponerse", () => {
    for (const { ranges } of STORE_INFO.hours) {
      let previousEnd = "00:00";
      for (const { start, end } of ranges) {
        expect(start).toMatch(TIME);
        expect(end).toMatch(TIME);
        expect(start < end).toBe(true);
        expect(start >= previousEnd).toBe(true);
        previousEnd = end;
      }
    }
  });

  it("los días cerrados son fechas AAAA-MM-DD reales", () => {
    for (const date of STORE_INFO.closedDates) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
    }
  });
});

describe("LOW_STOCK_THRESHOLD (EH-51)", () => {
  it("es un entero positivo: marca 'Últimas unidades' sin tapar el 'Sin stock'", () => {
    expect(Number.isInteger(LOW_STOCK_THRESHOLD)).toBe(true);
    expect(LOW_STOCK_THRESHOLD).toBeGreaterThan(0);
  });
});
