import { Router } from "express";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import {
  productBatches,
  products,
  stockAdjustments,
  users,
} from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const createAdjustmentSchema = z.object({
  batchId: z.string().uuid(),
  reason: z.enum([
    "Damaged",
    "Expired Write-off",
    "Physical Count",
    "Spilled/Broken",
    "Shrinkage",
  ]),
  deltaQty: z
    .number()
    .int()
    .refine((val) => val !== 0, "deltaQty must be non-zero"),
  unitLabel: z.string().min(1).max(40).default("piece"),
  notes: z.string().max(400).default(""),
});

router.get("/", async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        id: stockAdjustments.id,
        date: stockAdjustments.createdAt,
        productName: products.brandName,
        lotNumber: productBatches.lotNumber,
        reason: stockAdjustments.reason,
        deltaQty: stockAdjustments.deltaQty,
        unit: stockAdjustments.unitLabel,
        staff: users.name,
        notes: stockAdjustments.notes,
      })
      .from(stockAdjustments)
      .innerJoin(products, eq(stockAdjustments.productId, products.id))
      .innerJoin(productBatches, eq(stockAdjustments.batchId, productBatches.id))
      .innerJoin(users, eq(stockAdjustments.staffId, users.id))
      .orderBy(desc(stockAdjustments.createdAt))
      .limit(200);

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  requireRole("admin", "pharmacist"),
  validate({ body: createAdjustmentSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof createAdjustmentSchema>;
      const actor = req.user!;

      const created = await db.transaction(async (tx) => {
        const [batch] = await tx
          .select()
          .from(productBatches)
          .where(eq(productBatches.id, input.batchId))
          .for("update");

        if (!batch) throw notFound("Batch not found");

        const nextQty = batch.qtyRemaining + input.deltaQty;
        if (nextQty < 0) {
          throw badRequest(
            `Adjustment would make batch stock negative (current: ${batch.qtyRemaining}, delta: ${input.deltaQty})`
          );
        }

        await tx
          .update(productBatches)
          .set({ qtyRemaining: nextQty, updatedAt: new Date() })
          .where(eq(productBatches.id, batch.id));

        const [adj] = await tx
          .insert(stockAdjustments)
          .values({
            productId: batch.productId,
            batchId: batch.id,
            reason: input.reason,
            deltaQty: input.deltaQty,
            unitLabel: input.unitLabel,
            staffId: actor.id,
            notes: input.notes,
          })
          .returning();

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "STOCK_ADJUSTMENT",
            target: `Lot ${batch.lotNumber}`,
            details: `${input.reason}: ${input.deltaQty > 0 ? "+" : ""}${input.deltaQty} ${input.unitLabel} (new qty: ${nextQty})`,
          },
          tx
        );

        return { adjustment: adj!, newQtyRemaining: nextQty };
      });

      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  }
);

export const adjustmentsRouter = router;
