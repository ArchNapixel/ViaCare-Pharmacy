"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, BarChart3, TrendingUp, Package, Percent } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { formatPHP } from "@/lib/format";

type ReportTab = "sales" | "valuation" | "expiry" | "tax";

const REPORT_TABS: { key: ReportTab; label: string }[] = [
  { key: "sales", label: "Sales & Gross Margin" },
  { key: "valuation", label: "Inventory Valuation" },
  { key: "expiry", label: "Expiry & Loss Risk" },
  { key: "tax", label: "VAT & SC/PWD Summary" },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<ReportTab>("sales");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics & Compliance"
        title="Reports & Exports"
        description="Export pharmacy financial summaries, batch valuation, expiry loss projections, and PH VAT / SC-PWD books."
        actions={
          <>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
            >
              <FileSpreadsheet className="h-4 w-4 text-[#1d6fe2]" />
              Export CSV
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Month-to-Date Sales"
          value={formatPHP(412890)}
          sublabel="Dec 1 – Dec 15, 2026"
          icon={<BarChart3 className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Estimated Gross Margin"
          value="31.8%"
          sublabel={formatPHP(131299.02)}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Inventory Cost Value"
          value={formatPHP(298450)}
          sublabel="Across 8 active SKU lines"
          icon={<Package className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="SC / PWD Discounts Granted"
          value={formatPHP(18420.5)}
          sublabel="BIR VAT-exempt documented"
          icon={<Percent className="h-5 w-5" />}
          tone="amber"
        />
      </div>

      <SectionCard
        title="Report Explorer"
        description="Select a report category to preview before exporting."
        action={
          <div className="flex flex-wrap gap-1.5">
            {REPORT_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === tab.key
                    ? "bg-[#1d6fe2] text-white"
                    : "border border-[#dce7f3] bg-[#f8fbff] text-slate-600 hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        }
        noPadding
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Category / Metric</th>
                <th className="px-5 py-3 text-right">Units / Count</th>
                <th className="px-5 py-3 text-right">Gross Amount</th>
                <th className="px-5 py-3 text-right">Cost / Tax Impact</th>
                <th className="px-5 py-3 text-right">Net Contribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eaf1f8]">
              {activeTab === "sales" ? (
                <>
                  <tr className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      Prescription Maintenance (Rx)
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      1,420 pcs
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      {formatPHP(198400)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                      {formatPHP(132100)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-emerald-700">
                      {formatPHP(66300)}
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      Over-the-Counter (OTC) &amp; Analgesics
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      2,310 pcs
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      {formatPHP(142690)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                      {formatPHP(98450)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-emerald-700">
                      {formatPHP(44240)}
                    </td>
                  </tr>
                  <tr className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      Vitamins &amp; Supplements
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      890 pcs
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums">
                      {formatPHP(71800)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                      {formatPHP(51040.98)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-emerald-700">
                      {formatPHP(20759.02)}
                    </td>
                  </tr>
                </>
              ) : (
                <tr className="hover:bg-[#f8fbff]">
                  <td className="px-5 py-4 font-semibold text-slate-900">
                    {REPORT_TABS.find((t) => t.key === activeTab)?.label} Preview
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums">8 SKUs</td>
                  <td className="px-5 py-4 text-right tabular-nums">
                    {formatPHP(298450)}
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums text-slate-600">
                    {formatPHP(18420.5)}
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums font-semibold text-[#1d6fe2]">
                    Ready to Export
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
