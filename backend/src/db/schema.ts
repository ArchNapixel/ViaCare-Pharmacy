import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const staffRoleEnum = pgEnum("staff_role", [
  "admin",
  "pharmacist",
  "cashier",
]);

export const staffStatusEnum = pgEnum("staff_status", ["active", "inactive"]);

export const unitTierEnum = pgEnum("unit_tier", ["piece", "blister", "box"]);

export const discountTypeEnum = pgEnum("discount_type", [
  "Regular",
  "Senior Citizen",
  "PWD",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "Cash",
  "GCash",
  "Maya",
  "Card",
  "Split",
]);

export const saleStatusEnum = pgEnum("sale_status", ["paid", "voided"]);

export const shiftStatusEnum = pgEnum("shift_status", ["open", "closed"]);

export const shiftCashEventTypeEnum = pgEnum("shift_cash_event_type", [
  "Opening Float",
  "Cash-In",
  "Cash-Out / Drop",
  "Cash Sale",
]);

export const stockAdjustmentReasonEnum = pgEnum("stock_adjustment_reason", [
  "Damaged",
  "Expired Write-off",
  "Physical Count",
  "Spilled/Broken",
  "Shrinkage",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  username: text("username").unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  pinHash: text("pin_hash"),
  pinEnabled: boolean("pin_enabled").notNull().default(false),
  role: staffRoleEnum("role").notNull().default("cashier"),
  status: staffStatusEnum("status").notNull().default("active"),
  lastActiveAt: timestamp("last_active_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sku: text("sku").notNull().unique(),
    brandName: text("brand_name").notNull(),
    genericName: text("generic_name").notNull(),
    strength: text("strength").notNull().default(""),
    form: text("form").notNull().default(""),
    category: text("category").notNull().default("OTC"),
    isRx: boolean("is_rx").notNull().default(false),
    isVatable: boolean("is_vatable").notNull().default(true),
    reorderLevel: integer("reorder_level").notNull().default(20),
    isActive: boolean("is_active").notNull().default(true),
    imageKey: text("image_key"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_products_category").on(table.category),
    index("idx_products_brand_name").on(table.brandName),
  ]
);

export const productUnits = pgTable(
  "product_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    tier: unitTierEnum("tier").notNull(),
    label: text("label").notNull(),
    conversionQty: integer("conversion_qty").notNull().default(1),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    barcode: text("barcode").notNull(),
  },
  (table) => [
    uniqueIndex("uq_product_units_product_tier").on(
      table.productId,
      table.tier
    ),
    index("idx_product_units_barcode").on(table.barcode),
  ]
);

export const productBatches = pgTable(
  "product_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    lotNumber: text("lot_number").notNull(),
    mfgDate: date("mfg_date").notNull(),
    expiryDate: date("expiry_date").notNull(),
    supplier: text("supplier").notNull().default(""),
    unitCost: numeric("unit_cost", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    qtyInitial: integer("qty_initial").notNull(),
    qtyRemaining: integer("qty_remaining").notNull(),
    isQuarantined: boolean("is_quarantined").notNull().default(false),
    quarantinedAt: timestamp("quarantined_at", { withTimezone: true }),
    quarantineReason: text("quarantine_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_batches_fefo").on(
      table.productId,
      table.isQuarantined,
      table.expiryDate
    ),
    index("idx_batches_expiry_date").on(table.expiryDate),
  ]
);

export const shifts = pgTable(
  "shifts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    openedById: uuid("opened_by_id")
      .notNull()
      .references(() => users.id),
    closedById: uuid("closed_by_id").references(() => users.id),
    openedAt: timestamp("opened_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    openingFloat: numeric("opening_float", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    expectedCash: numeric("expected_cash", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    actualCash: numeric("actual_cash", { precision: 12, scale: 2 }),
    variance: numeric("variance", { precision: 12, scale: 2 }),
    status: shiftStatusEnum("status").notNull().default("open"),
  },
  (table) => [index("idx_shifts_status").on(table.status)]
);

export const sales = pgTable(
  "sales",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    receiptNo: text("receipt_no").notNull().unique(),
    shiftId: uuid("shift_id").references(() => shifts.id),
    cashierId: uuid("cashier_id")
      .notNull()
      .references(() => users.id),
    discountType: discountTypeEnum("discount_type")
      .notNull()
      .default("Regular"),
    discountIdNo: text("discount_id_no"),
    paymentMethod: paymentMethodEnum("payment_method").notNull().default("Cash"),
    vatableSales: numeric("vatable_sales", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    vatAmount: numeric("vat_amount", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    vatExemptSales: numeric("vat_exempt_sales", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    discountAmount: numeric("discount_amount", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    totalAmount: numeric("total_amount", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    cashTendered: numeric("cash_tendered", { precision: 12, scale: 2 }),
    changeDue: numeric("change_due", { precision: 12, scale: 2 }),
    status: saleStatusEnum("status").notNull().default("paid"),
    voidedById: uuid("voided_by_id").references(() => users.id),
    voidReason: text("void_reason"),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_sales_created_at").on(table.createdAt),
    index("idx_sales_shift_id").on(table.shiftId),
  ]
);

export const saleItems = pgTable(
  "sale_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    saleId: uuid("sale_id")
      .notNull()
      .references(() => sales.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => productBatches.id),
    brandName: text("brand_name").notNull(),
    genericName: text("generic_name").notNull(),
    unitTier: unitTierEnum("unit_tier").notNull(),
    unitLabel: text("unit_label").notNull(),
    conversionQty: integer("conversion_qty").notNull(),
    qty: integer("qty").notNull(),
    baseQtyDeducted: integer("base_qty_deducted").notNull(),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull(),
    lotNumber: text("lot_number").notNull(),
    expiryDate: date("expiry_date").notNull(),
  },
  (table) => [index("idx_sale_items_sale_id").on(table.saleId)]
);

export const shiftCashEvents = pgTable(
  "shift_cash_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    shiftId: uuid("shift_id")
      .notNull()
      .references(() => shifts.id, { onDelete: "cascade" }),
    type: shiftCashEventTypeEnum("type").notNull(),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    note: text("note").notNull().default(""),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => users.id),
    saleId: uuid("sale_id").references(() => sales.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_shift_cash_events_shift_id").on(table.shiftId)]
);

export const stockAdjustments = pgTable(
  "stock_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => productBatches.id),
    reason: stockAdjustmentReasonEnum("reason").notNull(),
    deltaQty: integer("delta_qty").notNull(),
    unitLabel: text("unit_label").notNull().default("piece"),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => users.id),
    notes: text("notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_stock_adjustments_created_at").on(table.createdAt),
    index("idx_stock_adjustments_product_id").on(table.productId),
  ]
);

export const pharmacyFiles = pgTable(
  "pharmacy_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bucket: text("bucket").notNull(),
    objectKey: text("object_key").notNull().unique(),
    fileName: text("file_name").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    entityType: text("entity_type").notNull().default("general"),
    entityId: uuid("entity_id"),
    uploadedById: uuid("uploaded_by_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_pharmacy_files_entity").on(table.entityType, table.entityId)]
);

export const pharmacySettings = pgTable("pharmacy_settings", {
  id: integer("id").primaryKey().default(1),
  storeName: text("store_name").notNull().default("ViaCare Pharmacy"),
  branchName: text("branch_name").notNull().default("Main Branch"),
  address: text("address").notNull().default(""),
  tin: text("tin").notNull().default(""),
  birPermitNo: text("bir_permit_no").notNull().default(""),
  receiptPrefix: text("receipt_prefix").notNull().default("VC"),
  vatRate: numeric("vat_rate", { precision: 5, scale: 4 })
    .notNull()
    .default("0.1200"),
  scPwdDiscountRate: numeric("sc_pwd_discount_rate", { precision: 5, scale: 4 })
    .notNull()
    .default("0.2000"),
  expiryCriticalDays: integer("expiry_critical_days").notNull().default(30),
  expiryWarningDays: integer("expiry_warning_days").notNull().default(90),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id),
    actorName: text("actor_name").notNull(),
    actorRole: staffRoleEnum("actor_role").notNull(),
    action: text("action").notNull(),
    target: text("target").notNull(),
    details: text("details").notNull().default(""),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_audit_logs_created_at").on(table.createdAt)]
);
