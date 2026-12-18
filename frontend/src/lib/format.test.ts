import { describe, expect, it } from "vitest";
import { formatPaisa } from "./format";

describe("formatPaisa", () => {
  it("uses lakh and crore grouping without losing paisa", () => {
    expect(formatPaisa(15_000_000)).toBe("Rs 1,50,000.00");
    expect(formatPaisa(12_345)).toBe("Rs 123.45");
    expect(formatPaisa(123_456_789_00)).toBe("Rs 12,34,56,789.00");
  });

  it("rejects fractional paisa values", () => {
    expect(() => formatPaisa(1.5)).toThrow(RangeError);
  });
});
