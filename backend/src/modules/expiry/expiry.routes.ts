import { Router } from "express";
import { asc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import {
  pharmacySettings,
  productBatches,
  products,
  stockAdjustments,
} from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { classifyExpiryBucket, type ExpiryBucket } from "../../lib/expiry.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });
const writeOffSchema = z.object({
  notes: z.string().max(300).default("Expired stock write-off"),
});

router.get("/", async (req, res, next) => {
  try {
    const filterBucket =
      typeof req.query.bucket === "string" ? req.query.bucket : undefined;

    const [settings] = await db.select().from(pharmacySettings).limit(1);
    const thresholds = {
      criticalDays: settings?.expiryCriticalDays ?? 30,
      warningDays: settings?.expiryWarningDays ?? 90,
    };

    const rows = await db
      .select({
        batch: productBatches,
        productBrandName: products.brandName,
        productGenericName: products.genericName,
        productSku: products.sku,
      })
      .from(productBatches)
      .innerJoin(products, eq(productBatches.productId, products.id))
      .where(gt(productBatches.qtyRemaining, 0))
      .orderBy(asc(productBatches.expiryDate));

    const summary: Record<ExpiryBucket, number> = {
      expired: 0,
      critical: 0,
      warning: 0,
      safe: 0,
      quarantined: 0,
    };

    const items = rows.map(
      ({ batch, productBrandName, productGenericName, productSku }) => {
        const { daysLeft, bucket } = classifyExpiryBucket(
          batch.expiryDate,
          batch.isQuarantined,
          thresholds
        );
        summary[bucket] += 1;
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
          qtyRemaining: batch.qtyRemaining,
          isQuarantined: batch.isQuarantined,
          quarantineReason: batch.quarantineReason,
        };
      }
    );

    const filtered =
      filterBucket && filterBucket !== "all"
        ? items.filter((item) => item.bucket === filterBucket)
        : items;

    res.json({ summary, data: filtered });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/:id/write-off",
  requireRole("admin", "pharmacist"),
  validate({ params: idParamSchema, body: writeOffSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const { notes } = req.body as z.infer<typeof writeOffSchema>;
      const actor = req.user!;

      const result = await db.transaction(async (tx) => {
        const [batch] = await tx
          .select()
          .from(productBatches)
          .where(eq(productBatches.id, id))
          .for("update");

        if (!batch) throw notFound("Batch not found");
        if (batch.qtyRemaining <= 0) {
          throw badRequest("Batch has no remaining stock to write off");
        }

        const qtyRemoved = batch.qtyRemaining;

        const [updatedBatch] = await tx
          .update(productBatches)
          .set({
            qtyRemaining: 0,
            isQuarantined: true,
            quarantinedAt: new Date(),
            quarantineReason: notes,
            updatedAt: new Date(),
          })
          .where(eq(productBatches.id, id))
          .returning();

        const [adjustment] = await tx
          .insert(stockAdjustments)
          .values({
            productId: batch.productId,
            batchId: batch.id,
            reason: "Expired Write-off",
            deltaQty: -qtyRemoved,
            unitLabel: "piece",
            staffId: actor.id,
            notes,
          })
          .returning();

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "EXPIRY_WRITE_OFF",
            target: `Lot ${batch.lotNumber}`,
            details: `Wrote off ${qtyRemoved} pcs (${notes})`,
          },
          tx
        );

        return { batch: updatedBatch, adjustment };
      });

      res.json({ data: result });
    } catch (err) {
      next(err);
    }
  }
);

export const expiryRouter = router;
