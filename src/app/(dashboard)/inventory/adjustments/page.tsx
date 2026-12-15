import { SlidersHorizontal, ClipboardCheck, AlertOctagon, Plus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import type { StockAdjustment } from "@/types/pharmacy";

export default function StockAdjustmentsPage() {
  const adjustments: StockAdjustment[] = [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventory Control"
        title="Stock Adjustments & Physical Count"
        description="Immutable ledger of damaged, spilled, expired write-offs, shrinkage, and cycle-count variances."
        actions={
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
          >
            <Plus className="h-4 w-4" />
            New Adjustment
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Adjustments This Month"
          value={String(adjustments.length)}
          sublabel="Reason-coded entries"
          icon={<SlidersHorizontal className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Expired Write-Offs"
          value="0 pcs"
          sublabel="Blocked from POS counter"
          icon={<AlertOctagon className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label="Cycle Count Accuracy"
          value="—"
          sublabel="No physical audit recorded yet"
          icon={<ClipboardCheck className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <SectionCard
        title="Adjustment Audit Ledger"
        description="Every stock modification requires a reason code and staff attribution."
        noPadding
      >
        {adjustments.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal className="h-5 w-5" />}
            title="No stock adjustments recorded"
            description="Damaged items, expired write-offs, and cycle-count variances will appear in this audit ledger."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Lot #</th>
                  <th className="px-5 py-3">Reason Code</th>
                  <th className="px-5 py-3 text-right">Qty Delta</th>
                  <th className="px-5 py-3">Staff</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {adjustments.map((adj) => (
                  <tr key={adj.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {adj.date}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {adj.productName}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                      {adj.lotNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={
                          adj.reason === "Expired Write-off"
                            ? "expired"
                            : adj.reason === "Physical Count"
                            ? "info"
                            : "warning"
                        }
                        label={adj.reason}
                      />
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right tabular-nums font-semibold ${
                        adj.deltaQty < 0 ? "text-rose-700" : "text-emerald-700"
                      }`}
                    >
                      {adj.deltaQty > 0 ? `+${adj.deltaQty}` : adj.deltaQty}{" "}
                      {adj.unit}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      {adj.staff}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {adj.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
