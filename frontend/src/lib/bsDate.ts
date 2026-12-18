import DateConverter from "@remotemerge/nepali-date-converter";

export type CalendarPreference = "BS" | "AD";

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function dateString(date: CalendarDate): string {
  return `${date.year}-${pad(date.month)}-${pad(date.day)}`;
}

function parseIsoDate(value: string): CalendarDate | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

export function isValidAdDate(value: string): boolean {
  const date = parseIsoDate(value);
  if (!date) return false;
  const parsed = new Date(Date.UTC(date.year, date.month - 1, date.day));
  return (
    parsed.getUTCFullYear() === date.year &&
    parsed.getUTCMonth() === date.month - 1 &&
    parsed.getUTCDate() === date.day
  );
}

export function toAdDate(bsDate: CalendarDate | string): string {
  const value = typeof bsDate === "string" ? bsDate : dateString(bsDate);
  const date = parseIsoDate(value);
  if (!date || date.month < 1 || date.month > 12 || date.day < 1 || date.day > 32) {
    throw new RangeError("Invalid BS calendar date.");
  }
  try {
    const converted = new DateConverter(value).toAd();
    return dateString({ year: converted.year, month: converted.month, day: converted.date });
  } catch (error) {
    if (error instanceof Error) throw new RangeError(error.message, { cause: error });
    throw error;
  }
}

export function fromAdDate(adDate: string): string {
  if (!isValidAdDate(adDate)) throw new RangeError("Invalid AD calendar date.");
  const converted = new DateConverter(adDate).toBs();
  return dateString({ year: converted.year, month: converted.month, day: converted.date });
}

export function isValidBsDate(value: string): boolean {
  try {
    toAdDate(value);
    return true;
  } catch (error) {
    if (error instanceof RangeError) return false;
    throw error;
  }
}

export function formatDatePair(adDate: string, preference: CalendarPreference): string {
  if (!isValidAdDate(adDate)) throw new RangeError("Invalid AD calendar date.");
  const bsDate = fromAdDate(adDate);
  return preference === "BS" ? `${bsDate} (${adDate})` : `${adDate} (${bsDate})`;
}

export function getBsMonthRange(year: number, month: number): { from: string; to: string } {
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError("BS month must be an integer from 1 to 12.");
  }

  const from = toAdDate({ year, month, day: 1 });
  let lastDay = 1;
  for (let day = 2; day <= 32; day++) {
    try {
      toAdDate({ year, month, day });
      lastDay = day;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      break;
    }
  }
  return { from, to: toAdDate({ year, month, day: lastDay }) };
}

export function getFiscalYearRange(startYear: number): { from: string; to: string } {
  if (!Number.isInteger(startYear)) throw new RangeError("Fiscal year must be an integer.");
  const from = toAdDate({ year: startYear, month: 4, day: 1 });
  const endYear = startYear + 1;
  let endDay = 1;
  for (let day = 2; day <= 32; day++) {
    try {
      toAdDate({ year: endYear, month: 3, day });
      endDay = day;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      break;
    }
  }
  return { from, to: toAdDate({ year: endYear, month: 3, day: endDay }) };
}

export function getTodayAdDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = new Map(parts.map(({ type, value }) => [type, value]));
  const year = values.get("year");
  const month = values.get("month");
  const day = values.get("day");
  if (!year || !month || !day) throw new Error("Could not determine today's farm date.");
  return `${year}-${month}-${day}`;
}
