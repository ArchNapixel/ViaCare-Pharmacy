import { Router } from "express";
import { and, asc, eq, ilike, inArray, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import {
  pharmacySettings,
  productBatches,
  products,
  productUnits,
} from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { notFound } from "../../lib/errors.js";
import { classifyExpiryBucket, type ExpiryBucket } from "../../lib/expiry.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const unitInputSchema = z.object({
  tier: z.enum(["piece", "blister", "box"]),
  label: z.string().min(1).max(60),
  conversionQty: z.number().int().min(1),
  price: z.number().nonnegative(),
  barcode: z.string().min(1).max(64),
});

const createProductSchema = z.object({
  sku: z.string().min(1).max(64).trim(),
  brandName: z.string().min(1).max(160).trim(),
  genericName: z.string().min(1).max(160).trim(),
  strength: z.string().max(80).default(""),
  form: z.string().max(80).default(""),
  category: z.string().min(1).max(80).default("OTC"),
  isRx: z.boolean().default(false),
  isVatable: z.boolean().default(true),
  reorderLevel: z.number().int().min(0).default(20),
  imageKey: z.string().nullable().optional(),
  units: z.array(unitInputSchema).min(1),
});

const updateProductSchema = createProductSchema.partial().omit({ sku: true });

const idParamSchema = z.object({
  id: z.string().uuid(),
});

async function getThresholds() {
  const [settings] = await db.select().from(pharmacySettings).limit(1);
  return {
    criticalDays: settings?.expiryCriticalDays ?? 30,
    warningDays: settings?.expiryWarningDays ?? 90,
  };
}

async function hydrateProducts(productRows: (typeof products.$inferSelect)[]) {
  if (productRows.length === 0) return [];
  const thresholds = await getThresholds();
  const productIds = productRows.map((p) => p.id);

  const [unitRows, batchRows] = await Promise.all([
    db
      .select()
      .from(productUnits)
      .where(inArray(productUnits.productId, productIds)),
    db
      .select()
      .from(productBatches)
      .where(inArray(productBatches.productId, productIds))
      .orderBy(asc(productBatches.expiryDate)),
  ]);

  const unitsByProduct = new Map<string, (typeof unitRows)[number][]>();
  for (const u of unitRows) {
    const arr = unitsByProduct.get(u.productId) ?? [];
    arr.push(u);
    unitsByProduct.set(u.productId, arr);
  }

  const batchesByProduct = new Map<string, (typeof batchRows)[number][]>();
  for (const b of batchRows) {
    const arr = batchesByProduct.get(b.productId) ?? [];
    arr.push(b);
    batchesByProduct.set(b.productId, arr);
  }

  return productRows.map((p) => {
    const units = (unitsByProduct.get(p.id) ?? []).map((u) => ({
      id: u.id,
      tier: u.tier,
      label: u.label,
      conversionQty: u.conversionQty,
      price: Number(u.price),
      barcode: u.barcode,
    }));

    const batches = (batchesByProduct.get(p.id) ?? []).map((b) => {
      const { daysLeft, bucket } = classifyExpiryBucket(
        b.expiryDate,
        b.isQuarantined,
        thresholds
      );
      return {
        id: b.id,
        lotNumber: b.lotNumber,
        mfgDate: b.mfgDate,
        expiryDate: b.expiryDate,
        daysLeft,
        bucket,
        supplier: b.supplier,
        unitCost: Number(b.unitCost),
        qtyInitial: b.qtyInitial,
        qtyRemaining: b.qtyRemaining,
        isQuarantined: b.isQuarantined,
      };
    });

    const sellableBatches = batches.filter(
      (b) => !b.isQuarantined && b.daysLeft > 0 && b.qtyRemaining > 0
    );
    const sellableStock = sellableBatches.reduce(
      (sum, b) => sum + b.qtyRemaining,
      0
    );
    const nearest = sellableBatches[0];

    return {
      id: p.id,
      sku: p.sku,
      brandName: p.brandName,
      genericName: p.genericName,
      strength: p.strength,
      form: p.form,
      category: p.category,
      isRx: p.isRx,
      isVatable: p.isVatable,
      reorderLevel: p.reorderLevel,
      imageKey: p.imageKey,
      sellableStock,
      nearestFefoLot: nearest?.lotNumber ?? "—",
      nearestExpiryDate: nearest?.expiryDate ?? "—",
      nearestBucket: (nearest?.bucket ?? "safe") as ExpiryBucket,
      units,
      batches,
    };
  });
}

router.get("/", async (req, res, next) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const category =
      typeof req.query.category === "string" ? req.query.category.trim() : "";

    const conditions = [eq(products.isActive, true)];
    if (category && category !== "All") {
      conditions.push(eq(products.category, category));
    }
    if (q) {
      const pattern = `%${q}%`;
      const barcodeMatches = await db
        .select({ productId: productUnits.productId })
        .from(productUnits)
        .where(ilike(productUnits.barcode, pattern));

      const barcodeIds = barcodeMatches.map((m) => m.productId);
      const searchCond =
        barcodeIds.length > 0
          ? or(
              ilike(products.brandName, pattern),
              ilike(products.genericName, pattern),
              ilike(products.sku, pattern),
              inArray(products.id, barcodeIds)
            )
          : or(
              ilike(products.brandName, pattern),
              ilike(products.genericName, pattern),
              ilike(products.sku, pattern)
            );
      if (searchCond) conditions.push(searchCond);
    }

    const rows = await db
      .select()
      .from(products)
      .where(and(...conditions))
      .orderBy(asc(products.brandName));

    const data = await hydrateProducts(rows);
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

router.get(
  "/:id",
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const [row] = await db
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!row) throw notFound("Product not found");

      const [hydrated] = await hydrateProducts([row]);
      res.json({ data: hydrated });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/",
  requireRole("admin", "pharmacist"),
  validate({ body: createProductSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof createProductSchema>;
      const actor = req.user!;

      const created = await db.transaction(async (tx) => {
        const [product] = await tx
          .insert(products)
          .values({
            sku: input.sku,
            brandName: input.brandName,
            genericName: input.genericName,
            strength: input.strength,
            form: input.form,
            category: input.category,
            isRx: input.isRx,
            isVatable: input.isVatable,
            reorderLevel: input.reorderLevel,
            imageKey: input.imageKey ?? null,
          })
          .returning();

        if (!product) throw new Error("Failed to insert product");

        await tx.insert(productUnits).values(
          input.units.map((u) => ({
            productId: product.id,
            tier: u.tier,
            label: u.label,
            conversionQty: u.conversionQty,
            price: u.price.toFixed(2),
            barcode: u.barcode,
          }))
        );

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "PRODUCT_CREATE",
            target: `${product.brandName} (${product.sku})`,
            details: `Created product with ${input.units.length} unit tier(s)`,
          },
          tx
        );

        return product;
      });

      const [hydrated] = await hydrateProducts([created]);
      res.status(201).json({ data: hydrated });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  "/:id",
  requireRole("admin", "pharmacist"),
  validate({ params: idParamSchema, body: updateProductSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const input = req.body as z.infer<typeof updateProductSchema>;
      const actor = req.user!;

      const updated = await db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(products)
          .where(eq(products.id, id))
          .limit(1);

        if (!existing) throw notFound("Product not found");

        const [product] = await tx
          .update(products)
          .set({
            ...(input.brandName !== undefined
              ? { brandName: input.brandName }
              : {}),
            ...(input.genericName !== undefined
              ? { genericName: input.genericName }
              : {}),
            ...(input.strength !== undefined
              ? { strength: input.strength }
              : {}),
            ...(input.form !== undefined ? { form: input.form } : {}),
            ...(input.category !== undefined
              ? { category: input.category }
              : {}),
            ...(input.isRx !== undefined ? { isRx: input.isRx } : {}),
            ...(input.isVatable !== undefined
              ? { isVatable: input.isVatable }
              : {}),
            ...(input.reorderLevel !== undefined
              ? { reorderLevel: input.reorderLevel }
              : {}),
            ...(input.imageKey !== undefined
              ? { imageKey: input.imageKey }
              : {}),
            updatedAt: new Date(),
          })
          .where(eq(products.id, id))
          .returning();

        if (input.units) {
          await tx
            .delete(productUnits)
            .where(eq(productUnits.productId, id));
          await tx.insert(productUnits).values(
            input.units.map((u) => ({
              productId: id,
              tier: u.tier,
              label: u.label,
              conversionQty: u.conversionQty,
              price: u.price.toFixed(2),
              barcode: u.barcode,
            }))
          );
        }

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "PRODUCT_UPDATE",
            target: `${product!.brandName} (${product!.sku})`,
            details: "Updated product details",
          },
          tx
        );

        return product!;
      });

      const [hydrated] = await hydrateProducts([updated]);
      res.json({ data: hydrated });
    } catch (err) {
      next(err);
    }
  }
);

export const productsRouter = router;
