export type BadgeVariant =
  | "rx"
  | "otc"
  | "expired"
  | "critical"
  | "warning"
  | "safe"
  | "quarantined"
  | "low_stock"
  | "in_stock"
  | "paid"
  | "voided"
  | "info";

const BADGE_STYLES: Record<BadgeVariant, string> = {
  rx: "bg-indigo-50 text-indigo-700 border-indigo-200",
  otc: "bg-sky-50 text-sky-700 border-sky-200",
  expired: "bg-rose-50 text-rose-700 border-rose-200",
  critical: "bg-rose-50 text-rose-700 border-rose-200",
  warning: "bg-amber-50 text-amber-800 border-amber-200",
  safe: "bg-emerald-50 text-emerald-700 border-emerald-200",
  quarantined: "bg-slate-100 text-slate-700 border-slate-300",
  low_stock: "bg-amber-50 text-amber-800 border-amber-200",
  in_stock: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  voided: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-[#ebf3fe] text-[#1d6fe2] border-[#cfe2fc]",
};

interface StatusBadgeProps {
  variant: BadgeVariant;
  label: string;
}

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${BADGE_STYLES[variant]}`}
    >
      {label}
    </span>
  );
}
