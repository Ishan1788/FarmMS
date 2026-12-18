import { describe, expect, it } from "vitest";
import {
  formatDatePair,
  fromAdDate,
  getBsMonthRange,
  getFiscalYearRange,
  isValidBsDate,
  toAdDate,
} from "./bsDate";

describe("BS and AD conversion", () => {
  it("converts the specified dates in both directions", () => {
    expect(toAdDate("2083-01-01")).toBe("2026-04-14");
    expect(toAdDate("2083-09-02")).toBe("2026-12-17");
    expect(fromAdDate("2026-12-17")).toBe("2083-09-02");
  });

  it("rejects impossible dates and formats both calendars", () => {
    expect(isValidBsDate("2083-09-02")).toBe(true);
    expect(isValidBsDate("2083-09-32")).toBe(false);
    expect(formatDatePair("2026-12-17", "BS")).toBe("2083-09-02 (2026-12-17)");
    expect(formatDatePair("2026-12-17", "AD")).toBe("2026-12-17 (2083-09-02)");
  });

  it("converts Nepali month and Shrawan-to-Ashadh fiscal-year boundaries", () => {
    expect(getBsMonthRange(2083, 9)).toEqual({ from: "2026-12-16", to: "2027-01-14" });
    const fiscalYear = getFiscalYearRange(2083);
    expect(fiscalYear.from).toBe(toAdDate("2083-04-01"));
    expect(fiscalYear.to).toBe(toAdDate("2084-03-31"));
  });
});
