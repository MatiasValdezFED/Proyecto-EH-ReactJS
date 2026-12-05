import { describe, expect, it } from "vitest";
import { STORE_INFO } from "./config";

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
