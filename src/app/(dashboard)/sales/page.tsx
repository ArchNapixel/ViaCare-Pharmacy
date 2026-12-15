"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, Receipt, Eye } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatPHP } from "@/lib/format";
import type { Sale } from "@/types/pharmacy";

export default function SalesPage() {
  const sales: Sale[] = [];
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "voided">(
    "all"
  );

  const filteredSales = sales.filter((sale) => {
    const matchesStatus =
      statusFilter === "all" || sale.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      sale.receiptNo.toLowerCase().includes(q) ||
      sale.cashier.toLowerCase().includes(q) ||
      sale.paymentMethod.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Counter Ledger"
        title="Sales History & Receipts"
        description="Inspect completed Official Receipts, dispensed FEFO lot numbers, VAT/SC-PWD totals, and supervisor voids."
        actions={
          <Link
            href="/pos"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
          >
            <Receipt className="h-4 w-4" />
            New Counter Sale
          </Link>
        }
      />

      <SectionCard
        title="Official Receipts"
        description="Select a receipt to view dispensed batches, reprint, or process a void/return."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search OR # or cashier..."
                className="rounded-lg border border-[#dce7f3] bg-[#f8fbff] py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#1d6fe2] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex rounded-lg border border-[#dce7f3] bg-[#f8fbff] p-0.5 text-xs">
              {(["all", "paid", "voided"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                    statusFilter === status
                      ? "bg-[#1d6fe2] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>
        }
        noPadding
      >
        {filteredSales.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-5 w-5" />}
            title="No sales receipts yet"
            description="Completed POS transactions will appear here with dispensed batch details, payment method, and tax breakdown."
            action={
              <Link
                href="/pos"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
              >
                Open POS Terminal
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Receipt #</th>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Cashier</th>
                  <th className="px-5 py-3">Classification</th>
                  <th className="px-5 py-3">Payment</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#1d6fe2]">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="hover:underline"
                      >
                        {sale.receiptNo}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {sale.timestamp}
                    </td>
                    <td className="px-5 py-3.5 text-slate-800">
                      {sale.cashier}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={
                          sale.discountType === "Regular" ? "info" : "safe"
                        }
                        label={sale.discountType}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700">
                      {sale.paymentMethod}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-slate-900">
                      {formatPHP(sale.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={sale.status}
                        label={sale.status === "paid" ? "Paid" : "Voided"}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/sales/${sale.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-[#dce7f3] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#1d6fe2] hover:text-[#1d6fe2]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Link>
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
