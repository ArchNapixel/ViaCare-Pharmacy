"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  PauseCircle,
  CheckCircle2,
  Printer,
  X,
  CreditCard,
  Banknote,
  Smartphone,
  Package,
  AlertCircle,
} from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { productsApi } from "@/lib/api";
import { formatPHP } from "@/lib/format";
import type { Product, UnitTier } from "@/types/pharmacy";

interface CartLine {
  product: Product;
  unitTier: UnitTier;
  qty: number;
}

const CATEGORIES = [
  "All",
  "Analgesics",
  "Antibiotics",
  "Maintenance",
  "Vitamins",
  "OTC",
];

type DiscountCustomerType = "Regular" | "Senior Citizen" | "PWD";
type PaymentMethod = "Cash" | "GCash" | "Maya" | "Card";

export default function PosTerminalPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [customerType, setCustomerType] =
    useState<DiscountCustomerType>("Regular");
  const [discountIdNo, setDiscountIdNo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Cash");
  const [cashTendered, setCashTendered] = useState("");
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [heldCartsCount, setHeldCartsCount] = useState(0);
  const [cart, setCart] = useState<CartLine[]>([]);

  useEffect(() => {
    let active = true;
    productsApi
      .list()
      .then((res) => {
        if (active) setProducts(res.data);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to load products."
          );
        }
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = products.filter((p) => {
    const matchesCategory = category === "All" || p.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.brandName.toLowerCase().includes(q) ||
      p.genericName.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.units.some((u) => u.barcode.includes(q));
    return matchesCategory && matchesQuery;
  });

  function addToCart(product: Product, unitTier: UnitTier) {
    setCart((prev) => {
      const existing = prev.find(
        (line) => line.product.id === product.id && line.unitTier === unitTier
      );
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id && line.unitTier === unitTier
            ? { ...line, qty: line.qty + 1 }
            : line
        );
      }
      return [...prev, { product, unitTier, qty: 1 }];
    });
  }

  function updateQty(productId: string, unitTier: UnitTier, delta: number) {
    setCart((prev) =>
      prev
        .map((line) =>
          line.product.id === productId && line.unitTier === unitTier
            ? { ...line, qty: line.qty + delta }
            : line
        )
        .filter((line) => line.qty > 0)
    );
  }

  function switchUnit(
    productId: string,
    oldTier: UnitTier,
    newTier: UnitTier
  ) {
    setCart((prev) =>
      prev.map((line) =>
        line.product.id === productId && line.unitTier === oldTier
          ? { ...line, unitTier: newTier }
          : line
      )
    );
  }

  function removeLine(productId: string, unitTier: UnitTier) {
    setCart((prev) =>
      prev.filter(
        (line) =>
          !(line.product.id === productId && line.unitTier === unitTier)
      )
    );
  }

  const isScOrPwd = customerType !== "Regular";
  let grossTotal = 0;
  let vatableSales = 0;
  let vatAmount = 0;
  let vatExemptSales = 0;
  let discountAmount = 0;

  for (const line of cart) {
    const unit =
      line.product.units.find((u) => u.tier === line.unitTier) ??
      line.product.units[0];
    const lineGross = unit.price * line.qty;
    grossTotal += lineGross;

    if (isScOrPwd) {
      const vatFreeBase = line.product.isVatable ? lineGross / 1.12 : lineGross;
      vatExemptSales += vatFreeBase;
      discountAmount += vatFreeBase * 0.2;
    } else if (line.product.isVatable) {
      const base = lineGross / 1.12;
      vatableSales += base;
      vatAmount += lineGross - base;
    } else {
      vatExemptSales += lineGross;
    }
  }

  const netPayable = isScOrPwd ? vatExemptSales - discountAmount : grossTotal;
  const tenderedNumber = Number.parseFloat(cashTendered) || 0;
  const changeDue = Math.max(0, tenderedNumber - netPayable);

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left Column: Product Finder */}
      <div className="space-y-4 lg:col-span-7 xl:col-span-8">
        <div className="space-y-3 rounded-xl border border-[#dce7f3] bg-white p-4 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search or scan barcode..."
                className="w-full rounded-lg border border-[#dce7f3] bg-[#f8fbff] py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? "bg-[#1d6fe2] text-white"
                    : "border border-[#dce7f3] bg-[#f8fbff] text-slate-600 hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid or Empty State */}
        {loadingProducts ? (
          <div className="rounded-xl border border-[#dce7f3] bg-white py-14 text-center text-sm text-slate-500 shadow-xs">
            Loading POS catalog...
          </div>
        ) : loadError ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-10 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4" />
            <span>{loadError}</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-[#dce7f3] bg-white shadow-xs">
            <EmptyState
              icon={<Package className="h-5 w-5" />}
              title="No products"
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
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex flex-col justify-between rounded-xl border border-[#dce7f3] bg-white p-4 shadow-xs transition-colors hover:border-[#9ec3f6]"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        {product.brandName}{" "}
                        <span className="font-normal text-slate-500">
                          {product.strength}
                        </span>
                      </h3>
                      <p className="line-clamp-1 text-xs text-slate-500">
                        {product.genericName} • {product.form}
                      </p>
                    </div>
                    <StatusBadge
                      variant={product.isRx ? "rx" : "otc"}
                      label={product.isRx ? "Rx" : "OTC"}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-[#eaf1f8] bg-[#f8fbff] px-2.5 py-1.5 text-[11px]">
                    <span className="text-slate-600">
                      FEFO:{" "}
                      <span className="font-mono font-semibold text-slate-800">
                        {product.nearestFefoLot}
                      </span>
                    </span>
                    <span
                      className={`font-medium ${
                        product.nearestBucket === "critical"
                          ? "text-rose-700"
                          : product.nearestBucket === "warning"
                          ? "text-amber-700"
                          : "text-emerald-700"
                      }`}
                    >
                      Exp {product.nearestExpiryDate}
                    </span>
                  </div>
                </div>

                <div className="mt-3 space-y-2 border-t border-[#eaf1f8] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Sellable Stock</span>
                    <span className="tabular-nums font-semibold text-slate-800">
                      {product.sellableStock} pcs
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.units.map((u) => {
                      const outOfStock =
                        product.sellableStock < u.conversionQty;
                      return (
                        <button
                          key={u.tier}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => addToCart(product, u.tier)}
                          title={
                            outOfStock
                              ? "Insufficient sellable stock"
                              : `Add 1 ${u.label}`
                          }
                          className="flex-1 rounded-lg border border-[#cfe2fc] bg-[#ebf3fe] px-2 py-1.5 text-center text-xs font-semibold text-[#1d6fe2] transition-colors hover:bg-[#1d6fe2] hover:text-white disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
                        >
                          <span className="block text-[10px] font-medium opacity-85">
                            {u.label}
                          </span>
                          <span className="tabular-nums">
                            {formatPHP(u.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Column: Active Cart & Checkout */}
      <div className="lg:col-span-5 xl:col-span-4">
        <div className="sticky top-20 flex flex-col rounded-xl border border-[#dce7f3] bg-white shadow-xs">
          {/* Cart Header */}
          <div className="flex items-center justify-between border-b border-[#eaf1f8] px-4 py-3.5">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-[#1d6fe2]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Active Cart ({cart.length})
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setHeldCartsCount((c) => c + 1)}
                className="inline-flex items-center gap-1 rounded-md border border-[#dce7f3] bg-[#f8fbff] px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-[#ebf3fe] hover:text-[#1d6fe2] disabled:opacity-50"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                Hold ({heldCartsCount})
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => setCart([])}
                className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Discount / Customer Type */}
          <div className="space-y-2 border-b border-[#eaf1f8] bg-[#f8fbff] px-4 py-3">
            <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              Customer
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                ["Regular", "Senior Citizen", "PWD"] as DiscountCustomerType[]
              ).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setCustomerType(type)}
                  className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${
                    customerType === type
                      ? "bg-[#1d6fe2] text-white"
                      : "border border-[#dce7f3] bg-white text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {type === "Senior Citizen" ? "Senior (20%)" : type}
                </button>
              ))}
            </div>
            {isScOrPwd ? (
              <input
                type="text"
                value={discountIdNo}
                onChange={(e) => setDiscountIdNo(e.target.value)}
                placeholder={`Enter ${customerType} OSCA / PWD ID #`}
                className="w-full rounded-lg border border-[#cfe2fc] bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-[#1d6fe2]"
              />
            ) : null}
          </div>

          {/* Cart Items */}
          <div className="max-h-[340px] divide-y divide-[#eaf1f8] overflow-y-auto px-4">
            {cart.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Cart is empty
              </div>
            ) : (
              cart.map((line) => {
                const unit =
                  line.product.units.find((u) => u.tier === line.unitTier) ??
                  line.product.units[0];
                return (
                  <div
                    key={`${line.product.id}-${line.unitTier}`}
                    className="space-y-2 py-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {line.product.brandName}{" "}
                          <span className="font-normal text-slate-500">
                            {line.product.strength}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          FEFO Lot:{" "}
                          <span className="font-mono font-semibold text-[#1d6fe2]">
                            {line.product.nearestFefoLot}
                          </span>{" "}
                          • Exp {line.product.nearestExpiryDate}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          removeLine(line.product.id, line.unitTier)
                        }
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={line.unitTier}
                        onChange={(e) =>
                          switchUnit(
                            line.product.id,
                            line.unitTier,
                            e.target.value as UnitTier
                          )
                        }
                        className="rounded-md border border-[#dce7f3] bg-[#f8fbff] px-2 py-1 text-xs font-medium text-slate-700"
                      >
                        {line.product.units.map((u) => (
                          <option key={u.tier} value={u.tier}>
                            {u.label} ({formatPHP(u.price)})
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(line.product.id, line.unitTier, -1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#dce7f3] bg-white text-slate-600 hover:bg-[#f4f8fc]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center tabular-nums text-xs font-semibold">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(line.product.id, line.unitTier, 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[#dce7f3] bg-white text-slate-600 hover:bg-[#f4f8fc]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <p className="tabular-nums text-sm font-semibold text-slate-900">
                        {formatPHP(unit.price * line.qty)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Totals & Checkout Button */}
          <div className="space-y-3 rounded-b-xl border-t border-[#dce7f3] bg-[#f8fbff] p-4">
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>VATable Sales</span>
                <span className="tabular-nums font-medium text-slate-800">
                  {formatPHP(vatableSales)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>12% VAT</span>
                <span className="tabular-nums font-medium text-slate-800">
                  {formatPHP(vatAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>VAT-Exempt Sales</span>
                <span className="tabular-nums font-medium text-slate-800">
                  {formatPHP(vatExemptSales)}
                </span>
              </div>
              {isScOrPwd ? (
                <div className="flex justify-between font-medium text-emerald-700">
                  <span>{customerType} Discount (20%)</span>
                  <span className="tabular-nums">
                    -{formatPHP(discountAmount)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-[#dce7f3] pt-2 text-base font-bold text-slate-900">
                <span>Total Payable</span>
                <span className="tabular-nums text-[#1d6fe2]">
                  {formatPHP(netPayable)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setShowCheckoutModal(true)}
              className="w-full rounded-lg bg-[#1d6fe2] py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#155bc0] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Pay ({formatPHP(netPayable)})
            </button>
          </div>
        </div>
      </div>

      {/* Checkout & Printable Receipt Modal */}
      {showCheckoutModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#dce7f3] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#eaf1f8] px-5 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                Checkout &amp; Receipt
              </h3>
              <button
                type="button"
                onClick={() => setShowCheckoutModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    { label: "Cash", icon: Banknote },
                    { label: "GCash", icon: Smartphone },
                    { label: "Maya", icon: Smartphone },
                    { label: "Card", icon: CreditCard },
                  ] as const
                ).map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPaymentMethod(label)}
                    className={`flex flex-col items-center gap-1 rounded-lg border py-2.5 text-xs font-semibold ${
                      paymentMethod === label
                        ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                        : "border-[#dce7f3] bg-white text-slate-600"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                ))}
              </div>

              {paymentMethod === "Cash" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Cash Tendered (₱)
                    </label>
                    <input
                      type="number"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 tabular-nums text-sm font-semibold focus:border-[#1d6fe2] focus:outline-none"
                    />
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2">
                    <p className="text-[11px] font-medium text-emerald-700">
                      Change Due
                    </p>
                    <p className="tabular-nums text-lg font-bold text-emerald-800">
                      {formatPHP(changeDue)}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="space-y-2 rounded-xl border border-dashed border-[#bfd6f2] bg-[#f8fbff] p-4 font-mono text-xs text-slate-700">
                <div className="text-center">
                  <p className="font-bold text-slate-900">VIACARE PHARMACY</p>
                  <p>Official Receipt (80mm Thermal)</p>
                </div>
                <div className="space-y-1 border-t border-dashed border-slate-300 pt-2">
                  {cart.map((line) => {
                    const unit =
                      line.product.units.find(
                        (u) => u.tier === line.unitTier
                      ) ?? line.product.units[0];
                    return (
                      <div
                        key={`${line.product.id}-${line.unitTier}`}
                        className="flex justify-between"
                      >
                        <span>
                          {line.qty}x {line.product.brandName} ({unit.label})
                        </span>
                        <span>{formatPHP(unit.price * line.qty)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-300 pt-2 font-bold text-slate-900">
                  <span>TOTAL ({paymentMethod})</span>
                  <span>{formatPHP(netPayable)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCheckoutModal(false)}
                  className="rounded-lg border border-[#dce7f3] bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f4f8fc]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setShowCheckoutModal(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm &amp; Print
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
