import { describe, expect, it } from "vitest";
import { isOrderId } from "./order-id";

describe("isOrderId", () => {
  it("acepta un UUID", () => {
    expect(isOrderId("3f2504e0-4f89-41d3-9a0c-0305e82c3301")).toBe(true);
  });

  it.each(["", "no-es-uuid", "123", "3f2504e0-4f89-41d3-9a0c", "' OR 1=1 --"])(
    "rechaza %j",
    (value) => {
      expect(isOrderId(value)).toBe(false);
    },
  );
});
