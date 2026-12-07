import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD, STORE_INFO } from "./config";

describe("STORE_INFO (EH-23)", () => {
  it("tiene dirección, horarios y un mapa embebido de Google Maps", () => {
    expect(STORE_INFO.address).toBeTruthy();
    expect(STORE_INFO.hours.length).toBeGreaterThan(0);
    expect(STORE_INFO.hours.every(({ days, time }) => days && time)).toBe(true);

    const url = new URL(STORE_INFO.mapsEmbedUrl);
    expect(url.protocol).toBe("https:");
    expect(url.hostname).toBe("www.google.com");
    expect(url.searchParams.get("output")).toBe("embed");
  });
});

describe("LOW_STOCK_THRESHOLD (EH-51)", () => {
  it("es un entero positivo: marca 'Últimas unidades' sin tapar el 'Sin stock'", () => {
    expect(Number.isInteger(LOW_STOCK_THRESHOLD)).toBe(true);
    expect(LOW_STOCK_THRESHOLD).toBeGreaterThan(0);
  });
});
