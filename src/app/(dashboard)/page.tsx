import Link from "next/link";
import {
  Banknote,
  Receipt,
  AlertTriangle,
  CalendarClock,
  ShoppingCart,
  PackagePlus,
  Wallet,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatPHP } from "@/lib/format";
import { PREVIEW_PRODUCTS } from "@/lib/preview-data";

export default function DashboardPage() {
  const expiryAlerts = PREVIEW_PRODUCTS.flatMap((product) =>
    product.batches
      .filter((b) => b.bucket === "expired" || b.bucket === "critical")
      .map((batch) => ({
        productId: product.id,
        brandName: product.brandName,
        genericName: product.genericName,
        strength: product.strength,
        ...batch,
      }))
  );

  const lowStockItems = PREVIEW_PRODUCTS.filter(
    (p) => p.sellableStock <= p.reorderLevel
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations Overview"
        title="ViaCare Pharmacy Dashboard"
        description="Real-time summary of counter sales, cash drawer shift status, low-stock items, and FEFO expiry alerts."
        actions={
          <>
            <Link
              href="/inventory"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-[#f8fbff]"
            >
              <PackagePlus className="h-4 w-4 text-[#1d6fe2]" />
              Receive Batch
            </Link>
            <Link
              href="/pos"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#155bc0]"
            >
              <ShoppingCart className="h-4 w-4" />
              New POS Sale
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's Gross Sales"
          value={formatPHP(28450)}
          sublabel="+12.4% vs. yesterday (VAT + Exempt)"
          icon={<Banknote className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Completed Transactions"
          value="64"
          sublabel="Avg. basket ₱444.53 • 1 voided"
          icon={<Receipt className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Low-Stock Products"
          value={String(lowStockItems.length)}
          sublabel="Below reorder threshold"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Critical / Expired Batches"
          value={String(expiryAlerts.length)}
          sublabel="Action required in FEFO monitor"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      {/* Active Shift & Quick Actions Banner */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#cfe2fc] bg-gradient-to-r from-[#ebf3fe] to-white p-5 lg:col-span-2 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1d6fe2] text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Register 1 • Morning Shift Open
                </h2>
                <StatusBadge variant="safe" label="Active" />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Cashier: <span className="font-medium">Camille Reyes</span> •
                Opening Float:{" "}
                <span className="tabular-nums font-medium">
                  {formatPHP(5000)}
                </span>{" "}
                • Expected Drawer:{" "}
                <span className="tabular-nums font-semibold text-slate-900">
                  {formatPHP(12956.21)}
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/pos/shift"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#bfd6f2] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d6fe2] hover:bg-[#ebf3fe]"
          >
            Manage Shift / Z-Read
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#dce7f3] bg-white p-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Weekly Trend
            </p>
            <p className="mt-1 tabular-nums text-xl font-semibold text-slate-900">
              {formatPHP(184920)}
            </p>
            <p className="text-xs text-emerald-700">
              +8.6% 7-day rolling revenue
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Actionable Alert Feeds */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="FEFO Expiry Alerts"
          description="Expired batches are POS-blocked; critical batches expire within 30 days."
          action={
            <Link
              href="/expiry"
              className="text-xs font-semibold text-[#1d6fe2] hover:underline"
            >
              Open Expiry Monitor →
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-[#eaf1f8]">
            {expiryAlerts.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#f8fbff]"
              >
                <div className="min-w-0">
                  <Link
                    href={`/inventory/${item.productId}`}
                    className="truncate text-sm font-semibold text-slate-900 hover:text-[#1d6fe2]"
                  >
                    {item.brandName}{" "}
                    <span className="font-normal text-slate-500">
                      ({item.genericName} {item.strength})
                    </span>
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Lot <span className="font-mono">{item.lotNumber}</span> •
                    Expires {item.expiryDate} •{" "}
                    <span className="tabular-nums font-medium">
                      {item.qtyRemaining} units
                    </span>
                  </p>
                </div>
                <StatusBadge
                  variant={item.bucket === "expired" ? "expired" : "critical"}
                  label={
                    item.bucket === "expired"
                      ? "Expired"
                      : `${item.daysLeft}d left`
                  }
                />
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Low-Stock Reorder Needed"
          description="Sellable stock (excluding expired/quarantined lots) at or below reorder level."
          action={
            <Link
              href="/inventory"
              className="text-xs font-semibold text-[#1d6fe2] hover:underline"
            >
              View Catalog →
            </Link>
          }
          noPadding
        >
          <div className="divide-y divide-[#eaf1f8]">
            {lowStockItems.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#f8fbff]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/inventory/${product.id}`}
                      className="truncate text-sm font-semibold text-slate-900 hover:text-[#1d6fe2]"
                    >
                      {product.brandName} {product.strength}
                    </Link>
                    <StatusBadge
                      variant={product.isRx ? "rx" : "otc"}
                      label={product.isRx ? "Rx" : "OTC"}
                    />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {product.genericName} • Reorder at {product.reorderLevel}{" "}
                    base units
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="tabular-nums text-sm font-semibold text-amber-700">
                    {product.sellableStock} left
                  </p>
                  <StatusBadge variant="low_stock" label="Reorder" />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
