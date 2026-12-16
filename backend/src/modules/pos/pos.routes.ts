import crypto from "node:crypto";
import { Router } from "express";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import {
  pharmacySettings,
  productBatches,
  products,
  productUnits,
  saleItems,
  sales,
  shiftCashEvents,
  shifts,
} from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { computePhTaxBreakdown } from "../../lib/tax.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const checkoutSchema = z.object({
  shiftId: z.string().uuid().optional(),
  discountType: z
    .enum(["Regular", "Senior Citizen", "PWD"])
    .default("Regular"),
  discountIdNo: z.string().max(80).optional(),
  paymentMethod: z.enum(["Cash", "GCash", "Maya", "Card", "Split"]),
  cashTendered: z.number().nonnegative().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        unitTier: z.enum(["piece", "blister", "box"]),
        qty: z.number().int().min(1),
      })
    )
    .min(1),
});

function generateReceiptNo(prefix: string): string {
  const now = new Date();
  const datePart = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("");
  const rand = crypto.randomInt(100000, 999999);
  return `${prefix}-${datePart}-${rand}`;
}

router.post(
  "/checkout",
  validate({ body: checkoutSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof checkoutSchema>;
      const actor = req.user!;

      if (
        input.discountType !== "Regular" &&
        (!input.discountIdNo || input.discountIdNo.trim().length === 0)
      ) {
        throw badRequest(
          `${input.discountType} transactions require an OSCA / PWD ID number`
        );
      }

      const result = await db.transaction(async (tx) => {
        const [settings] = await tx.select().from(pharmacySettings).limit(1);
        const receiptPrefix = settings?.receiptPrefix ?? "VC";
        const vatRate = Number(settings?.vatRate ?? 0.12);
        const scPwdRate = Number(settings?.scPwdDiscountRate ?? 0.2);

        // Resolve active shift if not explicitly provided
        let activeShiftId = input.shiftId ?? null;
        if (activeShiftId) {
          const [shift] = await tx
            .select()
            .from(shifts)
            .where(
              and(eq(shifts.id, activeShiftId), eq(shifts.status, "open"))
            )
            .limit(1);
          if (!shift) throw badRequest("Specified shift is not open");
        } else {
          const [openShift] = await tx
            .select()
            .from(shifts)
            .where(eq(shifts.status, "open"))
            .limit(1);
          activeShiftId = openShift?.id ?? null;
        }

        const preparedSaleItems: Array<{
          productId: string;
          batchId: string;
          brandName: string;
          genericName: string;
          unitTier: "piece" | "blister" | "box";
          unitLabel: string;
          conversionQty: number;
          qty: number;
          baseQtyDeducted: number;
          unitPrice: number;
          lineTotal: number;
          lotNumber: string;
          expiryDate: string;
        }> = [];

        const taxableLines: Array<{ lineGross: number; isVatable: boolean }> =
          [];

        for (const reqItem of input.items) {
          const [product] = await tx
            .select()
            .from(products)
            .where(eq(products.id, reqItem.productId))
            .limit(1);

          if (!product || !product.isActive) {
            throw notFound(`Product ${reqItem.productId} not found`);
          }

          const [unit] = await tx
            .select()
            .from(productUnits)
            .where(
              and(
                eq(productUnits.productId, product.id),
                eq(productUnits.tier, reqItem.unitTier)
              )
            )
            .limit(1);

          if (!unit) {
            throw badRequest(
              `Unit tier '${reqItem.unitTier}' is not configured for ${product.brandName}`
            );
          }

          const totalBaseNeeded = reqItem.qty * unit.conversionQty;
          const unitPrice = Number(unit.price);

          // Lock non-quarantined, non-expired batches in FEFO order
          const eligibleBatches = await tx
            .select()
            .from(productBatches)
            .where(
              and(
                eq(productBatches.productId, product.id),
                eq(productBatches.isQuarantined, false),
                gt(productBatches.qtyRemaining, 0),
                sql`${productBatches.expiryDate} > CURRENT_DATE`
              )
            )
            .orderBy(asc(productBatches.expiryDate), asc(productBatches.id))
            .for("update");

          const totalAvailable = eligibleBatches.reduce(
            (sum, b) => sum + b.qtyRemaining,
            0
          );

          if (totalAvailable < totalBaseNeeded) {
            throw conflict(
              `Insufficient sellable FEFO stock for ${product.brandName}`,
              {
                productId: product.id,
                neededBaseQty: totalBaseNeeded,
                availableBaseQty: totalAvailable,
              }
            );
          }

          let remainingBase = totalBaseNeeded;
          for (const batch of eligibleBatches) {
            if (remainingBase <= 0) break;
            const takeBase = Math.min(batch.qtyRemaining, remainingBase);

            await tx
              .update(productBatches)
              .set({
                qtyRemaining: batch.qtyRemaining - takeBase,
                updatedAt: new Date(),
              })
              .where(eq(productBatches.id, batch.id));

            const proportion = takeBase / totalBaseNeeded;
            const lineTotal =
              Math.round(unitPrice * reqItem.qty * proportion * 100) / 100;
            const lineQty = Math.max(
              1,
              Math.round(reqItem.qty * proportion)
            );

            preparedSaleItems.push({
              productId: product.id,
              batchId: batch.id,
              brandName: product.brandName,
              genericName: product.genericName,
              unitTier: unit.tier,
              unitLabel: unit.label,
              conversionQty: unit.conversionQty,
              qty: lineQty,
              baseQtyDeducted: takeBase,
              unitPrice,
              lineTotal,
              lotNumber: batch.lotNumber,
              expiryDate: batch.expiryDate,
            });

            remainingBase -= takeBase;
          }

          taxableLines.push({
            lineGross: unitPrice * reqItem.qty,
            isVatable: product.isVatable,
          });
        }

        const tax = computePhTaxBreakdown(
          taxableLines,
          input.discountType,
          vatRate,
          scPwdRate
        );

        let cashTendered: number | null = null;
        let changeDue: number | null = null;
        if (input.paymentMethod === "Cash") {
          cashTendered = input.cashTendered ?? tax.totalAmount;
          if (cashTendered < tax.totalAmount) {
            throw badRequest(
              `Cash tendered (${cashTendered.toFixed(2)}) is less than total payable (${tax.totalAmount.toFixed(2)})`
            );
          }
          changeDue = Math.round((cashTendered - tax.totalAmount) * 100) / 100;
        }

        const receiptNo = generateReceiptNo(receiptPrefix);

        const [sale] = await tx
          .insert(sales)
          .values({
            receiptNo,
            shiftId: activeShiftId,
            cashierId: actor.id,
            discountType: input.discountType,
            discountIdNo: input.discountIdNo?.trim() || null,
            paymentMethod: input.paymentMethod,
            vatableSales: tax.vatableSales.toFixed(2),
            vatAmount: tax.vatAmount.toFixed(2),
            vatExemptSales: tax.vatExemptSales.toFixed(2),
            discountAmount: tax.discountAmount.toFixed(2),
            totalAmount: tax.totalAmount.toFixed(2),
            cashTendered:
              cashTendered !== null ? cashTendered.toFixed(2) : null,
            changeDue: changeDue !== null ? changeDue.toFixed(2) : null,
            status: "paid",
          })
          .returning();

        const insertedItems = await tx
          .insert(saleItems)
          .values(
            preparedSaleItems.map((item) => ({
              saleId: sale!.id,
              productId: item.productId,
              batchId: item.batchId,
              brandName: item.brandName,
              genericName: item.genericName,
              unitTier: item.unitTier,
              unitLabel: item.unitLabel,
              conversionQty: item.conversionQty,
              qty: item.qty,
              baseQtyDeducted: item.baseQtyDeducted,
              unitPrice: item.unitPrice.toFixed(2),
              lineTotal: item.lineTotal.toFixed(2),
              lotNumber: item.lotNumber,
              expiryDate: item.expiryDate,
            }))
          )
          .returning();

        if (activeShiftId && input.paymentMethod === "Cash") {
          await tx.insert(shiftCashEvents).values({
            shiftId: activeShiftId,
            type: "Cash Sale",
            amount: tax.totalAmount.toFixed(2),
            note: `Receipt ${receiptNo}`,
            staffId: actor.id,
            saleId: sale!.id,
          });
        }

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "POS_CHECKOUT",
            target: receiptNo,
            details: `${input.paymentMethod} sale of PHP ${tax.totalAmount.toFixed(2)} (${insertedItems.length} batch line(s))`,
          },
          tx
        );

        return {
          ...sale!,
          vatableSales: Number(sale!.vatableSales),
          vatAmount: Number(sale!.vatAmount),
          vatExemptSales: Number(sale!.vatExemptSales),
          discountAmount: Number(sale!.discountAmount),
          totalAmount: Number(sale!.totalAmount),
          cashTendered:
            sale!.cashTendered !== null ? Number(sale!.cashTendered) : null,
          changeDue: sale!.changeDue !== null ? Number(sale!.changeDue) : null,
          items: insertedItems.map((i) => ({
            ...i,
            unitPrice: Number(i.unitPrice),
            lineTotal: Number(i.lineTotal),
          })),
        };
      });

      res.status(201).json({ data: result });
    } catch (err) {
      next(err);
    }
  }
);

export const posRouter = router;
