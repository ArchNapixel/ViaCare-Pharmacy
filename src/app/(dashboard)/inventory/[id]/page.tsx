import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PackagePlus } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPHP, getExpiryLabel } from "@/lib/format";
import { PREVIEW_ADJUSTMENTS, PREVIEW_PRODUCTS } from "@/lib/preview-data";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = PREVIEW_PRODUCTS.find((p) => p.id === id);

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/inventory"
          className="inline-flex items-center gap-1 text-[#1d6fe2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Product Catalog
        </Link>
      </div>

      <PageHeader
        eyebrow={`${product.sku} • ${product.category}`}
        title={`${product.brandName} ${product.strength}`}
        description={`${product.genericName} • ${product.form} • Reorder Level: ${product.reorderLevel} base units`}
        actions={
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
          >
            <PackagePlus className="h-4 w-4" />
            Receive New Batch
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <SectionCard
          title="Multi-Unit Selling Conversions"
          description="Unified base-unit inventory conversion tiers & barcodes."
          className="lg:col-span-1"
          noPadding
        >
          <div className="divide-y divide-[#eaf1f8]">
            {product.units.map((unit) => (
              <div
                key={unit.tier}
                className="flex items-center justify-between px-5 py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {unit.label}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500">
                    Barcode: {unit.barcode} • ={unit.conversionQty} base pcs
                  </p>
                </div>
                <p className="tabular-nums text-sm font-semibold text-[#1d6fe2]">
                  {formatPHP(unit.price)}
                </p>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="FEFO Batch & Lot Breakdown"
          description="Sorted by earliest expiration date (First Expired, First Out)."
          className="lg:col-span-2"
          noPadding
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Lot #</th>
                  <th className="px-5 py-3">Supplier</th>
                  <th className="px-5 py-3">Expiry Date</th>
                  <th className="px-5 py-3 text-right">Remaining</th>
                  <th className="px-5 py-3 text-right">Unit Cost</th>
                  <th className="px-5 py-3">FEFO Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {product.batches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                      {batch.lotNumber}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {batch.supplier}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700">
                      {batch.expiryDate}
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-semibold">
                      {batch.qtyRemaining} pcs
                    </td>
                    <td className="px-5 py-3.5 text-right tabular-nums text-slate-600">
                      {formatPHP(batch.unitCost)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={batch.bucket}
                        label={getExpiryLabel(batch.bucket)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Recent Stock Movement Card"
        description="Audit trail of receipts, sales, and adjustments."
        noPadding
      >
        <div className="divide-y divide-[#eaf1f8]">
          {PREVIEW_ADJUSTMENTS.slice(0, 3).map((adj) => (
            <div
              key={adj.id}
              className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
            >
              <div>
                <span className="font-semibold text-slate-900">
                  {adj.reason}
                </span>{" "}
                • Lot <span className="font-mono">{adj.lotNumber}</span> •{" "}
                <span className="text-slate-600">{adj.notes}</span>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`tabular-nums font-semibold ${
                    adj.deltaQty < 0 ? "text-rose-700" : "text-emerald-700"
                  }`}
                >
                  {adj.deltaQty > 0 ? `+${adj.deltaQty}` : adj.deltaQty}{" "}
                  {adj.unit}
                </span>
                <span className="text-slate-400">{adj.date}</span>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export default function ProductDetailPage(
  props: PageProps<"/inventory/[id]">
) {
  return (
    <Suspense
      fallback={
        <div className="rounded-xl border border-[#dce7f3] bg-white p-8 text-sm text-slate-500">
          Loading product stock card...
        </div>
      }
    >
      <ProductDetailContent params={props.params} />
    </Suspense>
  );
}
