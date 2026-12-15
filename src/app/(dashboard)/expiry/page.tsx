"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPHP, getExpiryLabel } from "@/lib/format";
import type { ExpiryBucket, Product } from "@/types/pharmacy";

const BUCKET_TABS: { key: "all" | ExpiryBucket; label: string }[] = [
  { key: "all", label: "All Batches" },
  { key: "expired", label: "Expired (POS-Blocked)" },
  { key: "critical", label: "Critical (≤30d)" },
  { key: "warning", label: "Warning (31–90d)" },
  { key: "safe", label: "Safe (>90d)" },
  { key: "quarantined", label: "Quarantined" },
];

export default function ExpiryMonitorPage() {
  const products: Product[] = [];
  const [bucket, setBucket] = useState<"all" | ExpiryBucket>("all");

  const allBatches = products
    .flatMap((product) =>
      product.batches.map((b) => ({
        ...b,
        productId: product.id,
        brandName: product.brandName,
        genericName: product.genericName,
        strength: product.strength,
        valueAtRisk: b.qtyRemaining * b.unitCost,
      }))
    )
    .sort((a, b) => a.daysLeft - b.daysLeft);

  const filteredBatches =
    bucket === "all"
      ? allBatches
      : allBatches.filter((b) => b.bucket === bucket);

  const expiredCount = allBatches.filter((b) => b.bucket === "expired").length;
  const criticalBatches = allBatches.filter((b) => b.bucket === "critical");
  const warningCount = allBatches.filter((b) => b.bucket === "warning").length;
  const criticalValue = criticalBatches.reduce(
    (sum, b) => sum + b.valueAtRisk,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="FEFO Command Center"
        title="Expiry & Batch Monitor"
        description="First Expired, First Out (FEFO) prioritization — block expired stock, quarantine defective lots, and clear near-expiry items."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Expired (POS-Blocked)"
          value={String(expiredCount)}
          sublabel="Cannot be sold at counter"
          icon={<ShieldAlert className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label="Critical (≤30 Days)"
          value={String(criticalBatches.length)}
          sublabel={`Value at risk: ${formatPHP(criticalValue)}`}
          icon={<CalendarClock className="h-5 w-5" />}
          tone="rose"
        />
        <StatCard
          label="Warning (31–90 Days)"
          value={String(warningCount)}
          sublabel="Prioritized automatically by FEFO"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Safe Batches (>90 Days)"
          value={String(allBatches.filter((b) => b.bucket === "safe").length)}
          sublabel="Healthy shelf life"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <SectionCard
        title="Batch Expiry Queue (Sorted Soonest First)"
        description="Use 1-click actions to quarantine expired lots, apply near-expiry markdowns, or dispose."
        action={
          <div className="flex flex-wrap gap-1.5">
            {BUCKET_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setBucket(tab.key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  bucket === tab.key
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
        {filteredBatches.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="No batches tracked yet"
            description="Receive stock batches in the Product Catalog to monitor lot expiration dates and FEFO queues here."
            action={
              <Link
                href="/inventory"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
              >
                Go to Product Catalog
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Lot #</th>
                  <th className="px-5 py-3">Medicine</th>
                  <th className="px-5 py-3">Supplier</th>
                  <th className="px-5 py-3">Expiry Date</th>
                  <th className="px-5 py-3 text-right">Remaining</th>
                  <th className="px-5 py-3 text-right">Cost Value</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">FEFO Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {filteredBatches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                      {batch.lotNumber}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/inventory/${batch.productId}`}
                        className="font-semibold text-slate-900 hover:text-[#1d6fe2]"
                      >
                        {batch.brandName} {batch.strength}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {batch.genericName}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {batch.supplier}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {batch.expiryDate}{" "}
                      <span className="text-slate-400">
                        (
                        {batch.daysLeft < 0
                          ? `${Math.abs(batch.daysLeft)}d ago`
                          : `${batch.daysLeft}d`}
                        )
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold">
                      {batch.qtyRemaining} pcs
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-700">
                      {formatPHP(batch.valueAtRisk)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={batch.bucket}
                        label={getExpiryLabel(batch.bucket)}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          className="rounded-md border border-[#dce7f3] bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#1d6fe2] hover:text-[#1d6fe2]"
                        >
                          Quarantine
                        </button>
                        <button
                          type="button"
                          className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                        >
                          Markdown
                        </button>
                        <button
                          type="button"
                          className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                        >
                          Dispose
                        </button>
                      </div>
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
