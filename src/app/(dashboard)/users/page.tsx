import { UserPlus, ShieldCheck, KeyRound, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { SectionCard } from "@/components/ui/SectionCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import type { AuditLog, StaffMember } from "@/types/pharmacy";

export default function UsersAndAuditPage() {
  const staffMembers: StaffMember[] = [];
  const auditLogs: AuditLog[] = [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Access Control & Security"
        title="Staff, Roles & Audit Log"
        description="Manage role-based access (Admin, Pharmacist, Cashier), 4-digit counter PINs, and sensitive action logs."
        actions={
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
          >
            <UserPlus className="h-4 w-4" />
            Add Staff Account
          </button>
        }
      />

      {/* Role Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#dce7f3] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Admin / Owner
            </h2>
            <StatusBadge variant="info" label="Full Access" />
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Full control over POS, Inventory, Expiry disposals, Reports, Staff
            RBAC, Audit Logs, and Store Settings.
          </p>
        </div>

        <div className="rounded-xl border border-[#dce7f3] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Pharmacist</h2>
            <StatusBadge variant="rx" label="Clinical & Stock" />
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Manages POS, Shift reconciliation, Product Catalog, FEFO Expiry
            Monitor, Stock Adjustments, and Reports.
          </p>
        </div>

        <div className="rounded-xl border border-[#dce7f3] bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Cashier</h2>
            <StatusBadge variant="otc" label="Counter Only" />
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Operates Dashboard, POS Terminal, Shift Cash Drawer, and Sales &amp;
            Receipt lookups. Voids require supervisor approval.
          </p>
        </div>
      </div>

      {/* Staff Directory */}
      <SectionCard
        title="Staff Directory"
        description="Active ViaCare Pharmacy accounts and counter PIN status."
        noPadding
      >
        {staffMembers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No staff accounts configured"
            description="Create staff accounts and assign Admin, Pharmacist, or Cashier roles."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Counter PIN</th>
                  <th className="px-5 py-3">Last Active</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {staffMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {member.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {member.email}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={
                          member.role === "admin"
                            ? "info"
                            : member.role === "pharmacist"
                            ? "rx"
                            : "otc"
                        }
                        label={member.role.toUpperCase()}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <KeyRound className="h-3.5 w-3.5 text-[#1d6fe2]" />
                        {member.pinEnabled ? "4-Digit PIN Set" : "Not Set"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {member.lastActive}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        variant={
                          member.status === "active" ? "safe" : "quarantined"
                        }
                        label={
                          member.status === "active" ? "Active" : "Inactive"
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Sensitive Action Audit Log */}
      <SectionCard
        title="Sensitive Action Audit Log"
        description="Immutable log of receipt voids, price changes, batch quarantines, and setting updates."
        action={
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1d6fe2]">
            <ShieldCheck className="h-4 w-4" />
            Tamper-Evident Log
          </span>
        }
        noPadding
      >
        {auditLogs.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title="No audit events recorded"
            description="Sensitive actions such as voids, price edits, and batch disposals will be logged here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#eaf1f8] bg-[#f8fbff] text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Staff Member</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Target</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaf1f8]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f8fbff]">
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {log.actor}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge variant="info" label={log.action} />
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">
                      {log.target}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
