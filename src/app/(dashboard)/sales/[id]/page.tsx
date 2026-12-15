import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPHP } from "@/lib/format";
import { PREVIEW_SALES } from "@/lib/preview-data";

async function SaleDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sale = PREVIEW_SALES.find((s) => s.id === id);

  if (!sale) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/sales"
          className="inline-flex items-center gap-1 text-[#1d6fe2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sales &amp; Receipts
        </Link>
      </div>

      <PageHeader
        eyebrow={`Official Receipt • ${sale.timestamp}`}
        title={sale.receiptNo}
        description={`Cashier: ${sale.cashier} • Tender: ${sale.paymentMethod} • Classification: ${sale.discountType}${sale.discountIdNo ? ` (${sale.discountIdNo})` : ""}`}
        actions={
          <>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
            >
              <Printer className="h-4 w-4 text-[#1d6fe2]" />
              Reprint Receipt
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RotateCcw className="h-4 w-4" />
              Void / Return
            </button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title="Dispensed Line Items & FEFO Batches"
          description="Exact batch/lot numbers deducted from inventory at checkout."
          className="lg:col-span-2"
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Medicine</th>
                  <th className="px-5 py-3">Unit</th>
                  <th className="px-5 py-3">FEFO Lot / Expiry</th>
                  <th className="px-5 py-3 text-right">Qty</th>
                  <th className="px-5 py-3 text-right">Unit Price</th>
                  <th className="px-5 py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {sale.items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/inventory/${item.productId}`}
                        className="font-semibold text-slate-900 hover:text-[#1d6fe2]"
                      >
                        {item.brandName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.genericName}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      {item.unitLabel}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-semibold text-[#1d6fe2]">
                        {item.lotNumber}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Exp {item.expiryDate}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-medium">
                      {item.qty}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                      {formatPHP(item.unitPrice)}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-slate-900">
                      {formatPHP(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>

        <SectionCard
          title="Tax & Payment Breakdown"
          action={
            <StatusBadge
              variant={sale.status}
              label={sale.status === "paid" ? "Paid" : "Voided"}
            />
          }
        >
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">VATable Sales</span>
              <span className="tabular-nums font-medium">
                {formatPHP(sale.vatableSales)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">12% VAT</span>
              <span className="tabular-nums font-medium">
                {formatPHP(sale.vatAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">VAT-Exempt Sales</span>
              <span className="tabular-nums font-medium">
                {formatPHP(sale.vatExemptSales)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>{sale.discountType} Discount</span>
              <span className="tabular-nums font-medium">
                -{formatPHP(sale.discountAmount)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#eaf1f8] pt-3 text-base font-bold text-slate-900">
              <span>Net Total Paid</span>
              <span className="tabular-nums text-[#1d6fe2]">
                {formatPHP(sale.totalAmount)}
              </span>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

export default function SaleDetailPage(props: PageProps<"/sales/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#dce7f3] bg-white p-8 text-sm text-slate-500">
          Loading receipt details...
        </div>
      }
    >
      <SaleDetailContent params={props.params} />
    </Suspense>
  );
}
