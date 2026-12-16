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
        title="Staff & Audit"
        actions={
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d6fe2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#155bc0]"
          >
            <UserPlus className="h-4 w-4" />
            Add Staff
          </button>
        }
      />

      {/* Staff Directory */}
      <SectionCard title="Staff" noPadding>
        {staffMembers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No staff accounts"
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
      <SectionCard title="Audit Log" noPadding>
        {auditLogs.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-5 w-5" />}
            title="No audit events"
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
