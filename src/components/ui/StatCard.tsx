import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  sublabel?: string;
  icon: ReactNode;
  tone?: "blue" | "emerald" | "amber" | "rose";
}

const TONE_STYLES: Record<NonNullable<StatCardProps["tone"]>, string> = {
  blue: "bg-[#ebf3fe] text-[#1d6fe2] border-[#cfe2fc]",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatCard({
  label,
  value,
  sublabel,
  icon,
  tone = "blue",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-[#dce7f3] bg-white p-5 shadow-xs transition-colors hover:border-[#bfd6f2]">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {label}
          </p>
          <p className="tabular-nums text-2xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          {sublabel ? (
            <p className="text-xs text-slate-500">{sublabel}</p>
          ) : null}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${TONE_STYLES[tone]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
