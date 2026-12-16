export type ExpiryBucket =
  | "expired"
  | "critical"
  | "warning"
  | "safe"
  | "quarantined";

export interface ExpiryThresholds {
  criticalDays: number;
  warningDays: number;
}

const DEFAULT_THRESHOLDS: ExpiryThresholds = {
  criticalDays: 30,
  warningDays: 90,
};

export function calculateDaysLeft(
  expiryDate: string | Date,
  now: Date = new Date()
): number {
  const exp =
    typeof expiryDate === "string"
      ? new Date(`${expiryDate}T00:00:00Z`)
      : expiryDate;
  const todayUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  const expUtc = Date.UTC(
    exp.getUTCFullYear(),
    exp.getUTCMonth(),
    exp.getUTCDate()
  );
  return Math.floor((expUtc - todayUtc) / (1000 * 60 * 60 * 24));
}

export function classifyExpiryBucket(
  expiryDate: string | Date,
  isQuarantined: boolean,
  thresholds: ExpiryThresholds = DEFAULT_THRESHOLDS,
  now: Date = new Date()
): { daysLeft: number; bucket: ExpiryBucket } {
  const daysLeft = calculateDaysLeft(expiryDate, now);

  if (isQuarantined) {
    return { daysLeft, bucket: "quarantined" };
  }
  if (daysLeft <= 0) {
    return { daysLeft, bucket: "expired" };
  }
  if (daysLeft <= thresholds.criticalDays) {
    return { daysLeft, bucket: "critical" };
  }
  if (daysLeft <= thresholds.warningDays) {
    return { daysLeft, bucket: "warning" };
  }
  return { daysLeft, bucket: "safe" };
}
