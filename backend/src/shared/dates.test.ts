import { describe, expect, it } from "vitest";
import { isValidAdDate } from "./dates.js";

describe("isValidAdDate", () => {
  it("accepts valid ISO calendar dates", () => {
    expect(isValidAdDate("2026-12-17")).toBe(true);
    expect(isValidAdDate("2024-02-29")).toBe(true);
  });

  it("rejects malformed and impossible dates", () => {
    expect(isValidAdDate("2026-02-29")).toBe(false);
    expect(isValidAdDate("2026-13-01")).toBe(false);
    expect(isValidAdDate("17-12-2026")).toBe(false);
  });
});
