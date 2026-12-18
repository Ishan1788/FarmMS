import { describe, expect, it } from "vitest";
import { formatPaisa } from "./money.js";

describe("formatPaisa", () => {
  it("uses lakh and crore grouping for rupee amounts", () => {
    expect(formatPaisa(15_000_000)).toBe("Rs 1,50,000.00");
    expect(formatPaisa(123_456_789_00)).toBe("Rs 12,34,56,789.00");
  });

  it("preserves paisa and rejects fractional or unsafe inputs", () => {
    expect(formatPaisa(12_345)).toBe("Rs 123.45");
    expect(formatPaisa(-50)).toBe("Rs -0.50");
    expect(() => formatPaisa(1.2)).toThrow(RangeError);
  });
});
