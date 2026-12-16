"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Receipt,
  AlertTriangle,
  CalendarClock,
  ShoppingCart,
  PackagePlus,
  Plus,
  Wallet,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useAuth } from "@/components/auth/AuthProvider";
import { reportsApi, type DashboardSummary } from "@/lib/api";
import { formatPHP } from "@/lib/format";

export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);

  useEffect(() => {
    let active = true;
    reportsApi
      .dashboard()
      .then((res) => {
        if (active) setSummary(res.data);
      })
      .catch(() => {
        // Keep zero fallback if dashboard metrics fail to load
      });
    return () => {
      active = false;
    };
  }, []);

  const canManageInventory =
    user?.role === "admin" || user?.role === "pharmacist";
  const criticalOrExpiredCount =
    (summary?.expiryAlerts.expired ?? 0) +
    (summary?.expiryAlerts.critical ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        actions={
          <>
            {canManageInventory ? (
              <Link
                href="/inventory/new"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfe2fc] bg-[#ebf3fe] px-3.5 py-2 text-xs font-semibold text-[#1d6fe2] shadow-2xs hover:bg-[#dbeafe]"
              >
                <Plus className="h-4 w-4" />
                Add New Item
              </Link>
            ) : null}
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
              New Sale
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's Sales"
          value={formatPHP(summary?.todayRevenue ?? 0)}
          icon={<Banknote className="h-5 w-5" />}
          tone="blue"
        />
        <StatCard
          label="Transactions"
          value={String(summary?.todayTransactions ?? 0)}
          icon={<Receipt className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Low Stock"
          value={String(summary?.lowStockCount ?? 0)}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Critical / Expired"
          value={String(criticalOrExpiredCount)}
          icon={<CalendarClock className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      {/* Shift & Trend Summary */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#cfe2fc] bg-gradient-to-r from-[#ebf3fe] to-white p-5 sm:flex-row sm:items-center lg:col-span-2">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1d6fe2] text-white">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  Cash Drawer Shift
                </h2>
                <StatusBadge variant="quarantined" label="Closed" />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Float:{" "}
                <span className="tabular-nums font-medium">
                  {formatPHP(0)}
                </span>{" "}
                • Expected:{" "}
                <span className="tabular-nums font-semibold text-slate-900">
                  {formatPHP(0)}
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/pos/shift"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#bfd6f2] bg-white px-3.5 py-2 text-xs font-semibold text-[#1d6fe2] hover:bg-[#ebf3fe]"
          >
            Open Shift
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-[#dce7f3] bg-white p-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Total Products
            </p>
            <p className="mt-1 tabular-nums text-xl font-semibold text-slate-900">
              {summary?.totalProducts ?? 0}
            </p>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#cfe2fc] bg-[#ebf3fe] text-[#1d6fe2]">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Actionable Alert Feeds */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Expiry Alerts"
          action={
            <Link
              href="/expiry"
              className="text-xs font-semibold text-[#1d6fe2] hover:underline"
            >
              View All →
            </Link>
          }
          noPadding
        >
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title={
              criticalOrExpiredCount > 0
                ? `${criticalOrExpiredCount} batch(es) need attention`
                : "No expiring batches"
            }
          />
        </SectionCard>

        <SectionCard
          title="Low Stock"
          action={
            <Link
              href="/inventory"
              className="text-xs font-semibold text-[#1d6fe2] hover:underline"
            >
              View All →
            </Link>
          }
          noPadding
        >
          <EmptyState
            icon={<AlertTriangle className="h-5 w-5" />}
            title={
              (summary?.lowStockCount ?? 0) > 0
                ? `${summary?.lowStockCount} item(s) at or below reorder level`
                : "No low-stock items"
            }
          />
        </SectionCard>
      </div>
    </div>
  );
}
