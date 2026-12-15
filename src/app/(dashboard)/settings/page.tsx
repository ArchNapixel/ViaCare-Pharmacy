"use client";

import { useState } from "react";
import { Save, Check } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [storeName, setStoreName] = useState("");
  const [tin, setTin] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [vatRate, setVatRate] = useState("12");
  const [scPwdDiscount, setScPwdDiscount] = useState("20");
  const [criticalDays, setCriticalDays] = useState("30");
  const [warningDays, setWarningDays] = useState("90");
  const [receiptSize, setReceiptSize] = useState<"58mm" | "80mm" | "A4">(
    "80mm"
  );

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <PageHeader
        eyebrow="System Configuration"
        title="Store & System Settings"
        description="Configure ViaCare branch details, Philippine VAT and SC/PWD discount rules, FEFO thresholds, and receipt printing."
        actions={
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
          >
            {saved ? (
              <>
                <Check className="h-4 w-4" />
                Settings Saved
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Store Profile & Receipt Header"
          description="Printed at the top of Official Receipts and Z-Reading summaries."
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Pharmacy / Branch Name
              </label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="e.g., ViaCare Pharmacy — Main Branch"
                className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 text-sm placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  BIR TIN
                </label>
                <input
                  type="text"
                  value={tin}
                  onChange={(e) => setTin(e.target.value)}
                  placeholder="000-000-000-000"
                  className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 font-mono text-sm placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Contact Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(02) 0000-0000"
                  className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 text-sm placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Branch Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, Barangay, City"
                className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 text-sm placeholder:text-slate-400 focus:border-[#1d6fe2] focus:outline-none"
              />
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Tax, Discounts & FEFO Rules"
          description="Philippine VAT computation and expiry alert windows."
        >
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Standard VAT Rate (%)
                </label>
                <input
                  type="number"
                  value={vatRate}
                  onChange={(e) => setVatRate(e.target.value)}
                  className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 tabular-nums text-sm focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Senior Citizen / PWD Discount (%)
                </label>
                <input
                  type="number"
                  value={scPwdDiscount}
                  onChange={(e) => setScPwdDiscount(e.target.value)}
                  className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 tabular-nums text-sm focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Critical Expiry Threshold (Days)
                </label>
                <input
                  type="number"
                  value={criticalDays}
                  onChange={(e) => setCriticalDays(e.target.value)}
                  className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 tabular-nums text-sm focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Warning Expiry Threshold (Days)
                </label>
                <input
                  type="number"
                  value={warningDays}
                  onChange={(e) => setWarningDays(e.target.value)}
                  className="w-full rounded-lg border border-[#dce7f3] px-3 py-2 tabular-nums text-sm focus:border-[#1d6fe2] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Default Receipt Paper Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(["58mm", "80mm", "A4"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setReceiptSize(fmt)}
                    className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                      receiptSize === fmt
                        ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                        : "border-[#dce7f3] bg-white text-slate-600"
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </form>
  );
}
