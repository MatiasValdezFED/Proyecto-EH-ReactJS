import { describe, expect, it } from "vitest";
import { metadata } from "./layout";

describe("layout raíz del panel (EH-67)", () => {
  it("marca todo el panel como noindex, nofollow", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
