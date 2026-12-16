import { db, type Database, type DbTransaction } from "../db/index.js";
import { auditLogs } from "../db/schema.js";

export interface AuditInput {
  actorId?: string | null;
  actorName: string;
  actorRole: "admin" | "pharmacist" | "cashier";
  action: string;
  target: string;
  details?: string;
  metadata?: Record<string, unknown>;
}

export async function recordAuditLog(
  input: AuditInput,
  executor: Database | DbTransaction = db
): Promise<void> {
  await executor.insert(auditLogs).values({
    actorId: input.actorId ?? null,
    actorName: input.actorName,
    actorRole: input.actorRole,
    action: input.action,
    target: input.target,
    details: input.details ?? "",
    metadata: input.metadata ?? null,
  });
}
