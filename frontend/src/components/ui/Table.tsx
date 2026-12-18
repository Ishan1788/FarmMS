import type { ReactNode } from "react";

export function Table({ headers, children, label }: { headers: string[]; children: ReactNode; label: string }) {
  return (
    <div className="w-full min-w-0 overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full min-w-[600px] text-left text-sm" aria-label={label}>
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>{headers.map((header) => <th key={header} className="px-4 py-3 font-medium">{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">{children}</tbody>
      </table>
    </div>
  );
}
