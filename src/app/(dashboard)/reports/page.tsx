"use client";

import { useState } from "react";
import {
  Download,
  FileSpreadsheet,
  BarChart3,
  TrendingUp,
  Package,
  Percent,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { EmptyState } from "@/components/ui/EmptyState";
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
  const activeTabLabel =
    REPORT_TABS.find((t) => t.key === activeTab)?.label ?? "Report";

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
          value={formatPHP(0)}
          sublabel="No sales recorded"
          icon={<BarChart3 className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Estimated Gross Margin"
          value="0.0%"
          sublabel={formatPHP(0)}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Inventory Cost Value"
          value={formatPHP(0)}
          sublabel="0 active SKU lines"
          icon={<Package className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="SC / PWD Discounts Granted"
          value={formatPHP(0)}
          sublabel="BIR VAT-exempt summary"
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
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" />}
          title={`No ${activeTabLabel} data available`}
          description="Once sales, inventory batches, and shifts are recorded, live summary tables will generate here for CSV and PDF export."
        />
      </SectionCard>
    </div>
  );
}
