import type { HTMLAttributes } from "react";

type Props = HTMLAttributes<HTMLSpanElement> & { tone?: "green" | "gray" | "amber" | "red" };

export function Badge({ tone = "gray", className = "", ...props }: Props) {
  const colors = {
    green: "bg-emerald-100 text-emerald-900",
    gray: "bg-slate-100 text-slate-700",
    amber: "bg-amber-100 text-amber-900",
    red: "bg-red-100 text-red-900",
  }[tone];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${colors} ${className}`} {...props} />;
}
