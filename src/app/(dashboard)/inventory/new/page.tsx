"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  ShoppingCart,
  Package,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { useAuth } from "@/components/auth/AuthProvider";
import { batchesApi, productsApi } from "@/lib/api";
import type { Product, UnitTier } from "@/types/pharmacy";

interface UnitDraft {
  tier: UnitTier;
  label: string;
  conversionQty: string;
  price: string;
  barcode: string;
}

const CATEGORIES = [
  "Analgesics",
  "Antibiotics",
  "Maintenance",
  "Vitamins",
  "OTC",
];

const TIER_DEFAULTS: Record<
  UnitTier,
  { label: string; conversionQty: string }
> = {
  piece: { label: "Piece", conversionQty: "1" },
  blister: { label: "Blister (10s)", conversionQty: "10" },
  box: { label: "Box (100s)", conversionQty: "100" },
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function oneYearFromTodayIso(): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export default function AddNewItemPage() {
  const { user } = useAuth();

  // Product fields
  const [sku, setSku] = useState("");
  const [brandName, setBrandName] = useState("");
  const [genericName, setGenericName] = useState("");
  const [strength, setStrength] = useState("");
  const [form, setForm] = useState("Tablet");
  const [category, setCategory] = useState("OTC");
  const [isRx, setIsRx] = useState(false);
  const [isVatable, setIsVatable] = useState(true);
  const [reorderLevel, setReorderLevel] = useState("20");

  // Selling unit tiers
  const [units, setUnits] = useState<UnitDraft[]>([
    {
      tier: "piece",
      label: "Piece",
      conversionQty: "1",
      price: "",
      barcode: "",
    },
  ]);

  // Initial stock batch (makes item immediately sellable in POS)
  const [includeInitialBatch, setIncludeInitialBatch] = useState(true);
  const [lotNumber, setLotNumber] = useState("");
  const [mfgDate, setMfgDate] = useState(todayIso);
  const [expiryDate, setExpiryDate] = useState(oneYearFromTodayIso);
  const [supplier, setSupplier] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [qtyInitial, setQtyInitial] = useState("100");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSummary, setCreatedSummary] = useState<{
    product: Product;
    batchLot?: string;
    batchQty?: number;
  } | null>(null);

  if (user && user.role === "cashier") {
    return (
      <div className="space-y-6">
        <PageHeader title="Add New Item" />
        <SectionCard title="Permission Required">
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              Only Admin or Pharmacist accounts can add items to inventory.
            </p>
            <p className="max-w-md text-xs text-slate-500">
              Sign out from the sidebar and sign in with an Admin or Pharmacist
              account to add products and stock batches.
            </p>
            <Link
              href="/"
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
            >
              Back to Dashboard
            </Link>
          </div>
        </SectionCard>
      </div>
    );
  }

  const usedTiers = new Set(units.map((u) => u.tier));
  const availableTiers = (["piece", "blister", "box"] as UnitTier[]).filter(
    (t) => !usedTiers.has(t)
  );

  function addUnitTier(tier: UnitTier) {
    const defaults = TIER_DEFAULTS[tier];
    setUnits((prev) => [
      ...prev,
      {
        tier,
        label: defaults.label,
        conversionQty: defaults.conversionQty,
        price: "",
        barcode: "",
      },
    ]);
  }

  function updateUnit(index: number, patch: Partial<UnitDraft>) {
    setUnits((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  function removeUnit(index: number) {
    setUnits((prev) => prev.filter((_, i) => i !== index));
  }

  function resetForm() {
    setSku("");
    setBrandName("");
    setGenericName("");
    setStrength("");
    setForm("Tablet");
    setCategory("OTC");
    setIsRx(false);
    setIsVatable(true);
    setReorderLevel("20");
    setUnits([
      {
        tier: "piece",
        label: "Piece",
        conversionQty: "1",
        price: "",
        barcode: "",
      },
    ]);
    setIncludeInitialBatch(true);
    setLotNumber("");
    setMfgDate(todayIso());
    setExpiryDate(oneYearFromTodayIso());
    setSupplier("");
    setUnitCost("");
    setQtyInitial("100");
    setError(null);
    setCreatedSummary(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedUnits = units.map((u) => ({
      tier: u.tier,
      label: u.label.trim(),
      conversionQty: Number.parseInt(u.conversionQty, 10),
      price: Number.parseFloat(u.price),
      barcode: u.barcode.trim(),
    }));

    for (const u of parsedUnits) {
      if (!u.label) {
        setError(`Please enter a label for the ${u.tier} selling unit.`);
        return;
      }
      if (!Number.isInteger(u.conversionQty) || u.conversionQty < 1) {
        setError(`Conversion quantity for ${u.label} must be at least 1.`);
        return;
      }
      if (!Number.isFinite(u.price) || u.price < 0) {
        setError(`Please enter a valid selling price for ${u.label}.`);
        return;
      }
      if (!u.barcode) {
        setError(`Please enter a barcode for ${u.label}.`);
        return;
      }
    }

    const parsedReorder = Number.parseInt(reorderLevel, 10);
    if (!Number.isInteger(parsedReorder) || parsedReorder < 0) {
      setError("Reorder level must be 0 or greater.");
      return;
    }

    const parsedQty = Number.parseInt(qtyInitial, 10);
    const parsedCost = unitCost.trim() === "" ? 0 : Number.parseFloat(unitCost);
    if (includeInitialBatch) {
      if (!lotNumber.trim()) {
        setError("Please enter a Lot Number for the initial stock batch.");
        return;
      }
      if (!Number.isInteger(parsedQty) || parsedQty < 1) {
        setError("Initial stock quantity must be at least 1 piece.");
        return;
      }
      if (!Number.isFinite(parsedCost) || parsedCost < 0) {
        setError("Unit cost must be 0 or greater.");
        return;
      }
      if (expiryDate <= todayIso()) {
        setError(
          "Expiry date must be in the future for the item to be sellable in POS."
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const productRes = await productsApi.create({
        sku: sku.trim(),
        brandName: brandName.trim(),
        genericName: genericName.trim(),
        strength: strength.trim(),
        form: form.trim(),
        category,
        isRx,
        isVatable,
        reorderLevel: parsedReorder,
        units: parsedUnits,
      });

      const createdProduct = productRes.data;
      let batchLot: string | undefined;
      let batchQty: number | undefined;

      if (includeInitialBatch) {
        try {
          await batchesApi.receive({
            productId: createdProduct.id,
            lotNumber: lotNumber.trim(),
            mfgDate,
            expiryDate,
            supplier: supplier.trim(),
            unitCost: parsedCost,
            qtyInitial: parsedQty,
          });
          batchLot = lotNumber.trim();
          batchQty = parsedQty;
        } catch (batchErr) {
          setError(
            `Product "${createdProduct.brandName}" was added to Inventory, but receiving the initial batch failed: ${
              batchErr instanceof Error ? batchErr.message : "Unknown error"
            }`
          );
          setSubmitting(false);
          return;
        }
      }

      setCreatedSummary({
        product: createdProduct,
        batchLot,
        batchQty,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save item.");
    } finally {
      setSubmitting(false);
    }
  }

  if (createdSummary) {
    return (
      <div className="space-y-6">
        <PageHeader title="Item Added" />
        <SectionCard title="Ready in Inventory & POS">
          <div className="mx-auto max-w-lg space-y-5 py-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>

            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                {createdSummary.product.brandName}{" "}
                {createdSummary.product.strength}
              </h2>
              <p className="text-xs text-slate-500">
                {createdSummary.product.genericName} • SKU{" "}
                <span className="font-mono font-semibold text-slate-700">
                  {createdSummary.product.sku}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-[#dce7f3] bg-[#f8fbff] p-4 text-left text-xs text-slate-600 space-y-1.5">
              <div className="flex justify-between">
                <span>Selling Units Configured</span>
                <span className="font-semibold text-slate-900">
                  {createdSummary.product.units.map((u) => u.label).join(", ")}
                </span>
              </div>
              {createdSummary.batchLot ? (
                <>
                  <div className="flex justify-between">
                    <span>Initial FEFO Batch</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {createdSummary.batchLot}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sellable Stock Added</span>
                    <span className="tabular-nums font-semibold text-emerald-700">
                      {createdSummary.batchQty} pcs (Live in POS)
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span>Initial Stock</span>
                  <span className="font-medium text-amber-700">
                    0 pcs (Receive a batch before selling in POS)
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Link
                href="/pos"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#155bc0]"
              >
                <ShoppingCart className="h-4 w-4" />
                Open in POS
              </Link>
              <Link
                href="/inventory"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce7f3] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
              >
                <Package className="h-4 w-4 text-[#1d6fe2]" />
                View in Inventory
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfe2fc] bg-[#ebf3fe] px-4 py-2.5 text-xs font-semibold text-[#1d6fe2] hover:bg-[#dbeafe]"
              >
                <Plus className="h-4 w-4" />
                Add Another Item
              </button>
            </div>
          </div>
        </SectionCard>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
        <Link
          href="/inventory"
          className="inline-flex items-center gap-1 text-[#1d6fe2] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Inventory
        </Link>
      </div>

      <PageHeader
        title="Add New Item"
        description="Add a medicine to Inventory and receive its initial batch so it is ready in POS."
        actions={
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-[#f8fbff]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#155bc0] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Saving Item..." : "Save to Inventory & POS"}
            </button>
          </div>
        }
      />

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Section 1: Product Details */}
      <SectionCard title="1. Item Information">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              SKU <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="e.g. VC-PARA-500"
              required
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Brand Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Biogesic"
              required
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Generic Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={genericName}
              onChange={(e) => setGenericName(e.target.value)}
              placeholder="e.g. Paracetamol"
              required
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Strength
            </label>
            <input
              type="text"
              value={strength}
              onChange={(e) => setStrength(e.target.value)}
              placeholder="e.g. 500mg"
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Dosage Form
            </label>
            <input
              type="text"
              value={form}
              onChange={(e) => setForm(e.target.value)}
              placeholder="e.g. Tablet, Capsule, Syrup"
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Classification
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsRx(false)}
                className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                  !isRx
                    ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                    : "border-[#dce7f3] bg-white text-slate-600"
                }`}
              >
                OTC
              </button>
              <button
                type="button"
                onClick={() => setIsRx(true)}
                className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                  isRx
                    ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                    : "border-[#dce7f3] bg-white text-slate-600"
                }`}
              >
                Rx (Prescription)
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Tax Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsVatable(true)}
                className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                  isVatable
                    ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                    : "border-[#dce7f3] bg-white text-slate-600"
                }`}
              >
                VATable (12%)
              </button>
              <button
                type="button"
                onClick={() => setIsVatable(false)}
                className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                  !isVatable
                    ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                    : "border-[#dce7f3] bg-white text-slate-600"
                }`}
              >
                VAT-Exempt
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Reorder Level (pcs)
            </label>
            <input
              type="number"
              min={0}
              value={reorderLevel}
              onChange={(e) => setReorderLevel(e.target.value)}
              className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 tabular-nums text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
            />
          </div>
        </div>
      </SectionCard>

      {/* Section 2: Selling Unit Tiers */}
      <SectionCard
        title="2. Selling Units & POS Pricing"
        action={
          availableTiers.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {availableTiers.map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => addUnitTier(tier)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#cfe2fc] bg-[#ebf3fe] px-2.5 py-1 text-xs font-semibold capitalize text-[#1d6fe2] hover:bg-[#dbeafe]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add {tier}
                </button>
              ))}
            </div>
          ) : null
        }
      >
        <div className="space-y-3">
          {units.map((unit, idx) => (
            <div
              key={unit.tier}
              className="grid gap-3 rounded-xl border border-[#e6eff8] bg-[#f8fbff] p-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-500 uppercase">
                  Tier
                </label>
                <div className="rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-xs font-semibold capitalize text-slate-800">
                  {unit.tier}
                </div>
              </div>

              <div className="sm:col-span-3">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Display Label *
                </label>
                <input
                  type="text"
                  value={unit.label}
                  onChange={(e) => updateUnit(idx, { label: e.target.value })}
                  placeholder="e.g. Piece"
                  required
                  className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Base Pcs *
                </label>
                <input
                  type="number"
                  min={1}
                  value={unit.conversionQty}
                  onChange={(e) =>
                    updateUnit(idx, { conversionQty: e.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 tabular-nums text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Price (₱) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={unit.price}
                  onChange={(e) => updateUnit(idx, { price: e.target.value })}
                  placeholder="0.00"
                  required
                  className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 tabular-nums text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>

              <div className="flex items-end gap-2 sm:col-span-3">
                <div className="flex-1">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Barcode *
                  </label>
                  <input
                    type="text"
                    value={unit.barcode}
                    onChange={(e) =>
                      updateUnit(idx, { barcode: e.target.value })
                    }
                    placeholder="Scan or type barcode"
                    required
                    className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none"
                  />
                </div>
                {units.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeUnit(idx)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                    aria-label={`Remove ${unit.tier} unit`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Section 3: Initial Stock Batch */}
      <SectionCard
        title="3. Initial Stock Batch (FEFO)"
        action={
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={includeInitialBatch}
              onChange={(e) => setIncludeInitialBatch(e.target.checked)}
              className="h-4 w-4 rounded border-[#dce7f3] text-[#1d6fe2] focus:ring-[#1d6fe2]"
            />
            Receive stock now (ready for POS)
          </label>
        }
      >
        {includeInitialBatch ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Lot Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={lotNumber}
                onChange={(e) => setLotNumber(e.target.value)}
                placeholder="e.g. LOT-2026-001"
                required={includeInitialBatch}
                className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Manufacture Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                required={includeInitialBatch}
                className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Expiry Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required={includeInitialBatch}
                className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Supplier
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="e.g. Unilab Distribution"
                className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Unit Cost (₱ / pc)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 tabular-nums text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Initial Quantity (pcs) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={1}
                value={qtyInitial}
                onChange={(e) => setQtyInitial(e.target.value)}
                required={includeInitialBatch}
                className="w-full rounded-lg border border-[#dce7f3] bg-white px-3 py-2 tabular-nums text-sm text-slate-900 focus:border-[#1d6fe2] focus:outline-none focus:ring-2 focus:ring-[#bfdbfe]"
              />
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Item will be created in Inventory with 0 sellable stock. You can
            receive a batch later before selling it in POS.
          </p>
        )}
      </SectionCard>
    </form>
  );
}
