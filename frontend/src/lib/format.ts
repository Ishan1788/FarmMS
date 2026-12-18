import type { CalendarPreference } from "./bsDate";
import { formatDatePair } from "./bsDate";

function groupIndianDigits(value: string): string {
  if (value.length <= 3) return value;
  return `${value.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${value.slice(-3)}`;
}

export function formatPaisa(amountPaisa: number): string {
  if (!Number.isSafeInteger(amountPaisa)) {
    throw new RangeError("Amount must be a safe integer number of paisa.");
  }
  const amount = BigInt(amountPaisa);
  const absolute = amount < 0n ? -amount : amount;
  const rupees = absolute / 100n;
  const paisa = absolute % 100n;
  return `Rs ${amount < 0n ? "-" : ""}${groupIndianDigits(rupees.toString())}.${paisa.toString().padStart(2, "0")}`;
}

export function formatDate(adDate: string, preference: CalendarPreference): string {
  return formatDatePair(adDate, preference);
}
