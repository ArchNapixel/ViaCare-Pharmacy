import { Router } from "express";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import {
  pharmacySettings,
  productBatches,
  products,
} from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { notFound } from "../../lib/errors.js";
import { classifyExpiryBucket } from "../../lib/expiry.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const receiveBatchSchema = z.object({
  productId: z.string().uuid(),
  lotNumber: z.string().min(1).max(80).trim(),
  mfgDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
  supplier: z.string().max(160).default(""),
  unitCost: z.number().nonnegative().default(0),
  qtyInitial: z.number().int().min(1),
});

const quarantineSchema = z.object({
  isQuarantined: z.boolean(),
  reason: z.string().max(250).optional(),
});

const idParamSchema = z.object({
  id: z.string().uuid(),
});

router.get("/", async (req, res, next) => {
  try {
    const productId =
      typeof req.query.productId === "string" ? req.query.productId : undefined;

    const [settings] = await db.select().from(pharmacySettings).limit(1);
    const thresholds = {
      criticalDays: settings?.expiryCriticalDays ?? 30,
      warningDays: settings?.expiryWarningDays ?? 90,
    };

    const query = db
      .select({
        batch: productBatches,
        productBrandName: products.brandName,
        productGenericName: products.genericName,
        productSku: products.sku,
      })
      .from(productBatches)
      .innerJoin(products, eq(productBatches.productId, products.id))
      .orderBy(asc(productBatches.expiryDate));

    const rows = productId
      ? await query.where(eq(productBatches.productId, productId))
      : await query;

    const data = rows.map(
      ({ batch, productBrandName, productGenericName, productSku }) => {
        const { daysLeft, bucket } = classifyExpiryBucket(
          batch.expiryDate,
          batch.isQuarantined,
          thresholds
        );
        return {
          id: batch.id,
          productId: batch.productId,
          productSku,
          productBrandName,
          productGenericName,
          lotNumber: batch.lotNumber,
          mfgDate: batch.mfgDate,
          expiryDate: batch.expiryDate,
          daysLeft,
          bucket,
          supplier: batch.supplier,
          unitCost: Number(batch.unitCost),
          qtyInitial: batch.qtyInitial,
          qtyRemaining: batch.qtyRemaining,
          isQuarantined: batch.isQuarantined,
          quarantineReason: batch.quarantineReason,
        };
      }
    );

    res.json({ data });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireRole("admin", "pharmacist"),
  validate({ body: receiveBatchSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof receiveBatchSchema>;
      const actor = req.user!;

      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (!product) throw notFound("Product not found");

      const created = await db.transaction(async (tx) => {
        const [batch] = await tx
          .insert(productBatches)
          .values({
            productId: input.productId,
            lotNumber: input.lotNumber,
            mfgDate: input.mfgDate,
            expiryDate: input.expiryDate,
            supplier: input.supplier,
            unitCost: input.unitCost.toFixed(2),
            qtyInitial: input.qtyInitial,
            qtyRemaining: input.qtyInitial,
          })
          .returning();

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "BATCH_RECEIVE",
            target: `${product.brandName} / Lot ${input.lotNumber}`,
            details: `Received ${input.qtyInitial} pcs (Exp: ${input.expiryDate})`,
          },
          tx
        );

        return batch!;
      });

      res.status(201).json({
        data: {
          ...created,
          unitCost: Number(created.unitCost),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  "/:id/quarantine",
  requireRole("admin", "pharmacist"),
  validate({ params: idParamSchema, body: quarantineSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const { isQuarantined, reason } = req.body as z.infer<
        typeof quarantineSchema
      >;
      const actor = req.user!;

      const updated = await db.transaction(async (tx) => {
        const [existing] = await tx
          .select()
          .from(productBatches)
          .where(eq(productBatches.id, id))
          .limit(1);

        if (!existing) throw notFound("Batch not found");

        const [batch] = await tx
          .update(productBatches)
          .set({
            isQuarantined,
            quarantinedAt: isQuarantined ? new Date() : null,
            quarantineReason: isQuarantined ? (reason ?? "Quarantined") : null,
            updatedAt: new Date(),
          })
          .where(eq(productBatches.id, id))
          .returning();

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: isQuarantined ? "BATCH_QUARANTINE" : "BATCH_RELEASE",
            target: `Lot ${existing.lotNumber}`,
            details: reason ?? (isQuarantined ? "Batch quarantined" : "Batch released"),
          },
          tx
        );

        return batch!;
      });

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export const batchesRouter = router;
