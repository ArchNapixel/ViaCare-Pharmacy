export type StaffRole = "admin" | "pharmacist" | "cashier";

export type ExpiryBucket =
  | "expired"
  | "critical"
  | "warning"
  | "safe"
  | "quarantined";

export type UnitTier = "piece" | "blister" | "box";

export type NavIconName =
  | "dashboard"
  | "pos"
  | "shift"
  | "sales"
  | "inventory"
  | "expiry"
  | "adjustments"
  | "reports"
  | "users"
  | "settings";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconName;
  roles: StaffRole[];
  badge?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export interface ProductUnitOption {
  tier: UnitTier;
  label: string;
  conversionQty: number;
  price: number;
  barcode: string;
}

export interface ProductBatchPreview {
  id: string;
  lotNumber: string;
  mfgDate: string;
  expiryDate: string;
  daysLeft: number;
  bucket: ExpiryBucket;
  supplier: string;
  unitCost: number;
  qtyRemaining: number;
}

export interface ProductPreview {
  id: string;
  sku: string;
  brandName: string;
  genericName: string;
  strength: string;
  form: string;
  category: string;
  isRx: boolean;
  isVatable: boolean;
  reorderLevel: number;
  sellableStock: number;
  nearestFefoLot: string;
  nearestExpiryDate: string;
  nearestBucket: ExpiryBucket;
  units: ProductUnitOption[];
  batches: ProductBatchPreview[];
}

export interface SaleLineItemPreview {
  id: string;
  productId: string;
  brandName: string;
  genericName: string;
  unitLabel: string;
  qty: number;
  unitPrice: number;
  lotNumber: string;
  expiryDate: string;
  lineTotal: number;
}

export interface SalePreview {
  id: string;
  receiptNo: string;
  timestamp: string;
  cashier: string;
  discountType: "Regular" | "Senior Citizen" | "PWD";
  discountIdNo?: string;
  paymentMethod: "Cash" | "GCash" | "Maya" | "Card" | "Split";
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  discountAmount: number;
  totalAmount: number;
  status: "paid" | "voided";
  items: SaleLineItemPreview[];
}

export interface ShiftCashEvent {
  id: string;
  time: string;
  type: "Opening Float" | "Cash-In" | "Cash-Out / Drop" | "Cash Sale";
  note: string;
  staff: string;
  amount: number;
}

export interface StockAdjustmentPreview {
  id: string;
  date: string;
  productName: string;
  lotNumber: string;
  reason:
    | "Damaged"
    | "Expired Write-off"
    | "Physical Count"
    | "Spilled/Broken"
    | "Shrinkage";
  deltaQty: number;
  unit: string;
  staff: string;
  notes: string;
}

export interface StaffMemberPreview {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  pinEnabled: boolean;
  lastActive: string;
  status: "active" | "inactive";
}

export interface AuditLogPreview {
  id: string;
  timestamp: string;
  actor: string;
  role: StaffRole;
  action: string;
  target: string;
  details: string;
}
