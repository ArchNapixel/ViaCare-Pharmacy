import { Wallet, ArrowDownCircle, ArrowUpCircle, FileCheck2 } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPHP } from "@/lib/format";
import type { ShiftCashEvent } from "@/types/pharmacy";

export default function ShiftPage() {
  const shiftEvents: ShiftCashEvent[] = [];
  const expectedCash = shiftEvents.reduce((sum, ev) => sum + ev.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shift & Drawer"
        actions={
          <>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
            >
              <ArrowDownCircle className="h-4 w-4 text-[#1d6fe2]" />
              Cash-In / Drop
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              <FileCheck2 className="h-4 w-4" />
              Open Shift
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Opening Float"
          value={formatPHP(0)}
          icon={<Wallet className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Cash Sales"
          value={formatPHP(0)}
          icon={<ArrowUpCircle className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Cash-In / Drops"
          value={formatPHP(0)}
          icon={<ArrowDownCircle className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Expected Cash"
          value={formatPHP(expectedCash)}
          icon={<FileCheck2 className="h-5 w-5" />}
          tone="blue"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title="Drawer Log"
          className="lg:col-span-2"
          noPadding
        >
          {shiftEvents.length === 0 ? (
            <EmptyState
              icon={<Wallet className="h-5 w-5" />}
              title="No drawer events"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Event Type</th>
                    <th className="px-5 py-3">Notes</th>
                    <th className="px-5 py-3">Staff</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaf1f8]">
                  {shiftEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-[#f8fbff]">
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {ev.time}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          variant={ev.amount < 0 ? "warning" : "info"}
                          label={ev.type}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{ev.note}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {ev.staff}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right tabular-nums font-semibold ${
                          ev.amount < 0 ? "text-rose-700" : "text-slate-900"
                        }`}
                      >
                        {ev.amount < 0 ? "-" : "+"}
                        {formatPHP(Math.abs(ev.amount))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Tender Summary">
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Cash</span>
              <span className="tabular-nums font-semibold text-slate-900">
                {formatPHP(0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">GCash / Maya</span>
              <span className="tabular-nums font-semibold text-slate-900">
                {formatPHP(0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Card</span>
              <span className="tabular-nums font-semibold text-slate-900">
                {formatPHP(0)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#eaf1f8] pt-3 font-semibold">
              <span className="text-slate-900">Total</span>
              <span className="tabular-nums text-[#1d6fe2]">
                {formatPHP(0)}
              </span>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
