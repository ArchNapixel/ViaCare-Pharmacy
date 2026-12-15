"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  ShieldCheck,
  CalendarClock,
  Layers,
  KeyRound,
  Mail,
  Delete,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"email" | "pin">("email");
  const [email, setEmail] = useState("elena.santos@viacare.ph");
  const [password, setPassword] = useState("••••••••••••");
  const [pin, setPin] = useState("");

  function handlePinDigit(digit: string) {
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
    }
  }

  function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push("/");
  }

  function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    router.push("/pos");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f8fc] p-4 sm:p-8">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border border-[#dce7f3] bg-white shadow-sm lg:grid-cols-2">
        {/* Left Clinical Branding Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-[#ebf3fe] via-[#e3effe] to-[#d6e7fd] p-8 sm:p-10">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1d6fe2] text-white shadow-xs">
                <Plus className="h-6 w-6 stroke-[2.75]" />
              </div>
              <div>
                <p className="text-lg font-semibold tracking-tight text-slate-900">
                  ViaCare Pharmacy
                </p>
                <p className="text-xs font-medium text-[#1d6fe2]">
                  Clinical POS &amp; FEFO Inventory
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                Faster counter checkout with built-in expiry safety.
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Designed for Philippine pharmacy operations—manage multi-unit
                medicines, FEFO batch rotation, and BIR-ready VAT &amp; SC/PWD
                discounts in one clean workspace.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 rounded-xl border border-white/70 bg-white/80 p-3.5">
                <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-[#1d6fe2]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    FEFO Expiry Protection
                  </p>
                  <p className="text-xs text-slate-600">
                    Automatically dispenses soonest-to-expire batches and blocks
                    expired stock at the counter.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-white/70 bg-white/80 p-3.5">
                <Layers className="mt-0.5 h-5 w-5 shrink-0 text-[#1d6fe2]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Multi-Unit Dispensing
                  </p>
                  <p className="text-xs text-slate-600">
                    Sell seamlessly by Piece, Blister Pack, or Box while tracking
                    unified base-unit inventory.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-white/70 bg-white/80 p-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1d6fe2]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    PH VAT &amp; Senior / PWD Ready
                  </p>
                  <p className="text-xs text-slate-600">
                    Instant 12% VAT breakdown and 20% VAT-exempt Senior/PWD
                    computations with shift Z-Reading.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-8 text-xs text-slate-500">
            ViaCare Pharmacy System • Main Branch Terminal
          </p>
        </div>

        {/* Right Sign-In Form */}
        <div className="flex flex-col justify-center p-8 sm:p-10">
          <div className="mx-auto w-full max-w-sm space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Staff Sign In
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Sign in with your account or switch cashiers using your 4-digit
                PIN.
              </p>
            </div>

            {/* Auth Mode Tabs */}
            <div className="grid grid-cols-2 rounded-lg border border-[#dce7f3] bg-[#f8fbff] p-1">
              <button
                type="button"
                onClick={() => setMode("email")}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === "email"
                    ? "bg-[#1d6fe2] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                Email &amp; Password
              </button>
              <button
                type="button"
                onClick={() => setMode("pin")}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === "pin"
                    ? "bg-[#1d6fe2] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                4-Digit Cashier PIN
              </button>
            </div>

            {mode === "email" ? (
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-email"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Staff Email
                  </label>
                  <input
                    id="staff-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1d6fe2] focus:ring-2 focus:ring-[#bfdbfe]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="staff-password"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <input
                    id="staff-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1d6fe2] focus:ring-2 focus:ring-[#bfdbfe]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#1d6fe2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#155bc0]"
                >
                  Sign In to Workspace
                </button>
              </form>
            ) : (
              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div className="space-y-2 text-center">
                  <p className="text-xs font-semibold text-slate-600">
                    Enter 4-Digit Counter PIN
                  </p>
                  <div className="flex justify-center gap-3">
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className={`flex h-11 w-11 items-center justify-center rounded-lg border text-lg font-bold ${
                          pin[idx]
                            ? "border-[#1d6fe2] bg-[#ebf3fe] text-[#1d6fe2]"
                            : "border-[#dce7f3] bg-[#f8fbff] text-slate-300"
                        }`}
                      >
                        {pin[idx] ? "•" : "—"}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handlePinDigit(d)}
                      className="rounded-lg border border-[#dce7f3] bg-white py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPin("")}
                    className="rounded-lg border border-[#dce7f3] bg-[#f8fbff] py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePinDigit("0")}
                    className="rounded-lg border border-[#dce7f3] bg-white py-2.5 text-sm font-semibold text-slate-800 hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    onClick={() => setPin((prev) => prev.slice(0, -1))}
                    className="flex items-center justify-center rounded-lg border border-[#dce7f3] bg-[#f8fbff] py-2.5 text-slate-600 hover:bg-slate-100"
                    aria-label="Backspace PIN digit"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#1d6fe2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#155bc0]"
                >
                  Unlock POS Register
                </button>
              </form>
            )}

            {/* Quick Preview Role Links */}
            <div className="border-t border-[#eaf1f8] pt-4">
              <p className="mb-2 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Quick Preview Access
              </p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => router.push("/")}
                  className="rounded-lg border border-[#dce7f3] bg-[#f8fbff] px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#1d6fe2] hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/expiry")}
                  className="rounded-lg border border-[#dce7f3] bg-[#f8fbff] px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#1d6fe2] hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                >
                  Pharmacist
                </button>
                <button
                  type="button"
                  onClick={() => router.push("/pos")}
                  className="rounded-lg border border-[#dce7f3] bg-[#f8fbff] px-2.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#1d6fe2] hover:bg-[#ebf3fe] hover:text-[#1d6fe2]"
                >
                  Cashier
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
