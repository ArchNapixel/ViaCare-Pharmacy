"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Plus, Eye, Package, AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { productsApi } from "@/lib/api";
import { formatPHP } from "@/lib/format";
import type { Product } from "@/types/pharmacy";

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [rxFilter, setRxFilter] = useState<"all" | "rx" | "otc">("all");

  useEffect(() => {
    let active = true;
    productsApi
      .list()
      .then((res) => {
        if (active) setProducts(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load inventory."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = products.filter((p) => {
    const matchesRx =
      rxFilter === "all" || (rxFilter === "rx" ? p.isRx : !p.isRx);
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.brandName.toLowerCase().includes(q) ||
      p.genericName.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q);
    return matchesRx && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory"
        actions={
          <>
            <Link
              href="/inventory/adjustments"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
            >
              Adjustments
            </Link>
            <Link
              href="/inventory/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              <Plus className="h-4 w-4" />
              Add New Item
            </Link>
          </>
        }
      />

      <SectionCard
        title={`Products (${filteredProducts.length})`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search brand, generic, SKU..."
                className="rounded-lg border border-[#dce7f3] bg-[#f8fbff] py-1.5 pr-3 pl-8 text-xs text-slate-900 focus:border-[#1d6fe2] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex rounded-lg border border-[#dce7f3] bg-[#f8fbff] p-0.5 text-xs">
              {(["all", "rx", "otc"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setRxFilter(type)}
                  className={`rounded-md px-2.5 py-1 font-medium uppercase ${
                    rxFilter === type
                      ? "bg-[#1d6fe2] text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        }
        noPadding
      >
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading inventory...
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-rose-600">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="No products yet"
            action={
              <Link
                href="/inventory/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
              >
                <Plus className="h-4 w-4" />
                Add New Item
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Product (Brand / Generic)</th>
                  <th className="px-5 py-3">Class</th>
                  <th className="px-5 py-3">Selling Units</th>
                  <th className="px-5 py-3 text-right">Sellable Stock</th>
                  <th className="px-5 py-3">Nearest FEFO</th>
                  <th className="px-5 py-3 text-right">Base Price</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Stock Card</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {filteredProducts.map((product) => {
                  const isLow = product.sellableStock <= product.reorderLevel;
                  return (
                    <tr key={product.id} className="hover:bg-[#f8fbff]">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/inventory/${product.id}`}
                          className="font-semibold text-slate-900 hover:text-[#1d6fe2]"
                        >
                          {product.brandName} {product.strength}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {product.genericName} • {product.form}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          variant={product.isRx ? "rx" : "otc"}
                          label={product.isRx ? "Rx" : "OTC"}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {product.units.map((u) => u.label).join(" / ")}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-slate-900">
                        {product.sellableStock} pcs
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-semibold text-slate-800">
                          {product.nearestFefoLot}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Exp {product.nearestExpiryDate}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums font-medium text-slate-900">
                        {formatPHP(product.units[0]?.price ?? 0)}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          variant={isLow ? "low_stock" : "in_stock"}
                          label={isLow ? "Low Stock" : "In Stock"}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/inventory/${product.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#dce7f3] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-[#1d6fe2] hover:text-[#1d6fe2]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
