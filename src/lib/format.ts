import type { ExpiryBucket } from "@/types/pharmacy";

const phpFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPHP(amount: number): string {
  return phpFormatter.format(amount);
}

export function getExpiryLabel(bucket: ExpiryBucket): string {
  switch (bucket) {
    case "expired":
      return "Expired (POS-Blocked)";
    case "critical":
      return "Critical (≤30d)";
    case "warning":
      return "Warning (31–90d)";
    case "safe":
      return "Safe (>90d)";
    case "quarantined":
      return "Quarantined";
  }
}
