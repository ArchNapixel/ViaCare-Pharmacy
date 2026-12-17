"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, KeyRound, User, Delete, AlertCircle } from "lucide-react";
import { authApi } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"account" | "pin">("account");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handlePinDigit(digit: string) {
    setError(null);
    if (pin.length < 4) {
      setPin((prev) => prev + digit);
    }
  }

  async function handleAccountSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authApi.login(identifier.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length !== 4) {
      setError("Please enter your 4-digit PIN.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await authApi.pinLogin(pin);
      router.replace("/pos");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid 4-digit PIN.");
      setPin("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f4f8fc] p-4">
      <div className="w-full max-w-sm rounded-2xl border border-[#dce7f3] bg-white p-7 shadow-sm">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d6fe2] text-white shadow-xs">
              <Plus className="h-5 w-5 stroke-[2.75]" />
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              ViaCare Pharmacy
            </h1>
          </div>

          <div className="grid grid-cols-2 rounded-lg border border-[#dce7f3] bg-[#f8fbff] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("account");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === "account"
                  ? "bg-[#1d6fe2] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("pin");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                mode === "pin"
                  ? "bg-[#1d6fe2] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              PIN
            </button>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {mode === "account" ? (
            <form onSubmit={handleAccountSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="staff-identifier"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Username or Email
                </label>
                <input
                  id="staff-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin or name@viacare.ph"
                  required
                  className="w-full rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1d6fe2] focus:ring-2 focus:ring-[#bfdbfe]"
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
                  placeholder="••••••••"
                  required
                  className="w-full rounded-lg border border-[#dce7f3] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#1d6fe2] focus:ring-2 focus:ring-[#bfdbfe]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#1d6fe2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#155bc0] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Signing In..." : "Sign In"}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="flex justify-center gap-3 pt-1">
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
                disabled={submitting || pin.length !== 4}
                className="w-full rounded-lg bg-[#1d6fe2] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#155bc0] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Unlocking..." : "Unlock POS"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
