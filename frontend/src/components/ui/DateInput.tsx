import { useEffect, useState } from "react";
import {
  formatDatePair,
  fromAdDate,
  isValidAdDate,
  isValidBsDate,
  toAdDate,
  type CalendarPreference,
} from "@/lib/bsDate";

export function DateInput({
  id,
  label,
  value,
  onChange,
  calendar,
}: {
  id: string;
  label: string;
  value: string;
  onChange(value: string): void;
  calendar: CalendarPreference;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!value) {
      setText("");
      return;
    }
    try {
      setText(calendar === "BS" ? fromAdDate(value) : value);
      setError(null);
    } catch (reason) {
      setText(value);
      setError(reason instanceof Error ? reason.message : "Date is outside the supported range.");
    }
  }, [calendar, value]);

  function handleChange(nextText: string) {
    setText(nextText);
    setError(null);
    if (!nextText) {
      onChange("");
      return;
    }

    try {
      if (calendar === "AD" && isValidAdDate(nextText)) {
        fromAdDate(nextText);
        onChange(nextText);
      } else if (calendar === "BS" && isValidBsDate(nextText)) {
        onChange(toAdDate(nextText));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Date is outside the supported range.");
    }
  }

  let pairedDate = "Enter a date to see its other-calendar equivalent.";
  if (value) {
    try {
      pairedDate = formatDatePair(value, calendar);
    } catch (reason) {
      pairedDate = reason instanceof Error ? reason.message : "Date is outside the supported range.";
    }
  }

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        maxLength={10}
        placeholder="YYYY-MM-DD"
        value={text}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => {
          if (!text) return;
          const valid = calendar === "BS" ? isValidBsDate(text) : isValidAdDate(text);
          if (!valid) setError(`Enter a valid ${calendar} date in YYYY-MM-DD format.`);
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-help ${id}-error` : `${id}-help`}
        className={`min-h-11 rounded-lg border bg-white px-3 text-base outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100 ${error ? "border-red-400" : "border-slate-300"}`}
      />
      <p id={`${id}-help`} className="text-xs text-slate-500">{pairedDate}</p>
      {error && <p id={`${id}-error`} className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
