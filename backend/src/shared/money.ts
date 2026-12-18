function groupIndianDigits(value: string): string {
  if (value.length <= 3) return value;
  const lastThree = value.slice(-3);
  const remaining = value.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${remaining},${lastThree}`;
}

export function formatPaisa(amountPaisa: number): string {
  if (!Number.isSafeInteger(amountPaisa)) {
    throw new RangeError("Amount must be a safe integer number of paisa.");
  }

  const amount = BigInt(amountPaisa);
  const rupees = amount / 100n;
  const paisa = (amount < 0n ? -amount : amount) % 100n;
  const sign = amount < 0n ? "-" : "";
  return `Rs ${sign}${groupIndianDigits(rupees.toString().replace("-", ""))}.${paisa.toString().padStart(2, "0")}`;
}
