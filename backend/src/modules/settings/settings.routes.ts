import { Router } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { pharmacySettings } from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const updateSettingsSchema = z.object({
  storeName: z.string().min(1).max(160).optional(),
  branchName: z.string().min(1).max(120).optional(),
  address: z.string().max(300).optional(),
  tin: z.string().max(60).optional(),
  birPermitNo: z.string().max(80).optional(),
  receiptPrefix: z.string().min(1).max(12).optional(),
  vatRate: z.number().min(0).max(1).optional(),
  scPwdDiscountRate: z.number().min(0).max(1).optional(),
  expiryCriticalDays: z.number().int().min(1).max(365).optional(),
  expiryWarningDays: z.number().int().min(1).max(730).optional(),
});

router.get("/", async (_req, res, next) => {
  try {
    let [settings] = await db.select().from(pharmacySettings).limit(1);
    if (!settings) {
      [settings] = await db
        .insert(pharmacySettings)
        .values({ id: 1 })
        .returning();
    }

    res.json({
      data: {
        ...settings!,
        vatRate: Number(settings!.vatRate),
        scPwdDiscountRate: Number(settings!.scPwdDiscountRate),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  "/",
  requireRole("admin"),
  validate({ body: updateSettingsSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof updateSettingsSchema>;
      const actor = req.user!;

      const [updated] = await db
        .update(pharmacySettings)
        .set({
          ...(input.storeName !== undefined
            ? { storeName: input.storeName }
            : {}),
          ...(input.branchName !== undefined
            ? { branchName: input.branchName }
            : {}),
          ...(input.address !== undefined ? { address: input.address } : {}),
          ...(input.tin !== undefined ? { tin: input.tin } : {}),
          ...(input.birPermitNo !== undefined
            ? { birPermitNo: input.birPermitNo }
            : {}),
          ...(input.receiptPrefix !== undefined
            ? { receiptPrefix: input.receiptPrefix }
            : {}),
          ...(input.vatRate !== undefined
            ? { vatRate: input.vatRate.toFixed(4) }
            : {}),
          ...(input.scPwdDiscountRate !== undefined
            ? { scPwdDiscountRate: input.scPwdDiscountRate.toFixed(4) }
            : {}),
          ...(input.expiryCriticalDays !== undefined
            ? { expiryCriticalDays: input.expiryCriticalDays }
            : {}),
          ...(input.expiryWarningDays !== undefined
            ? { expiryWarningDays: input.expiryWarningDays }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(pharmacySettings.id, 1))
        .returning();

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "SETTINGS_UPDATE",
        target: "pharmacy_settings",
        details: "Updated pharmacy configuration",
      });

      res.json({
        data: {
          ...updated!,
          vatRate: Number(updated!.vatRate),
          scPwdDiscountRate: Number(updated!.scPwdDiscountRate),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export const settingsRouter = router;
