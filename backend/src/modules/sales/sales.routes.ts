import { Router } from "express";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { productBatches, saleItems, sales, users } from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });
const voidSaleSchema = z.object({
  reason: z.string().min(3).max(300).trim(),
});

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(
      Number.parseInt(String(req.query.limit ?? "50"), 10) || 50,
      200
    );

    const rows = await db
      .select({
        sale: sales,
        cashierName: users.name,
      })
      .from(sales)
      .innerJoin(users, eq(sales.cashierId, users.id))
      .orderBy(desc(sales.createdAt))
      .limit(limit);

    const saleIds = rows.map((r) => r.sale.id);
    const items =
      saleIds.length > 0
        ? await db
            .select()
            .from(saleItems)
            .where(inArray(saleItems.saleId, saleIds))
        : [];

    const itemsBySale = new Map<string, (typeof items)[number][]>();
    for (const item of items) {
      const arr = itemsBySale.get(item.saleId) ?? [];
      arr.push(item);
      itemsBySale.set(item.saleId, arr);
    }

    const data = rows.map(({ sale, cashierName }) => ({
      id: sale.id,
      receiptNo: sale.receiptNo,
      timestamp: sale.createdAt,
      cashier: cashierName,
      discountType: sale.discountType,
      discountIdNo: sale.discountIdNo ?? undefined,
      paymentMethod: sale.paymentMethod,
      vatableSales: Number(sale.vatableSales),
      vatAmount: Number(sale.vatAmount),
      vatExemptSales: Number(sale.vatExemptSales),
      discountAmount: Number(sale.discountAmount),
      totalAmount: Number(sale.totalAmount),
      status: sale.status,
      voidReason: sale.voidReason,
      items: (itemsBySale.get(sale.id) ?? []).map((i) => ({
        id: i.id,
        productId: i.productId,
        brandName: i.brandName,
        genericName: i.genericName,
        unitLabel: i.unitLabel,
        qty: i.qty,
        unitPrice: Number(i.unitPrice),
        lotNumber: i.lotNumber,
        expiryDate: i.expiryDate,
        lineTotal: Number(i.lineTotal),
      })),
    }));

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
        .select({
          sale: sales,
          cashierName: users.name,
        })
        .from(sales)
        .innerJoin(users, eq(sales.cashierId, users.id))
        .where(eq(sales.id, id))
        .limit(1);

      if (!row) throw notFound("Sale not found");

      const items = await db
        .select()
        .from(saleItems)
        .where(eq(saleItems.saleId, id));

      res.json({
        data: {
          id: row.sale.id,
          receiptNo: row.sale.receiptNo,
          timestamp: row.sale.createdAt,
          cashier: row.cashierName,
          discountType: row.sale.discountType,
          discountIdNo: row.sale.discountIdNo ?? undefined,
          paymentMethod: row.sale.paymentMethod,
          vatableSales: Number(row.sale.vatableSales),
          vatAmount: Number(row.sale.vatAmount),
          vatExemptSales: Number(row.sale.vatExemptSales),
          discountAmount: Number(row.sale.discountAmount),
          totalAmount: Number(row.sale.totalAmount),
          cashTendered:
            row.sale.cashTendered !== null
              ? Number(row.sale.cashTendered)
              : null,
          changeDue:
            row.sale.changeDue !== null ? Number(row.sale.changeDue) : null,
          status: row.sale.status,
          voidReason: row.sale.voidReason,
          voidedAt: row.sale.voidedAt,
          items: items.map((i) => ({
            id: i.id,
            productId: i.productId,
            batchId: i.batchId,
            brandName: i.brandName,
            genericName: i.genericName,
            unitLabel: i.unitLabel,
            qty: i.qty,
            baseQtyDeducted: i.baseQtyDeducted,
            unitPrice: Number(i.unitPrice),
            lotNumber: i.lotNumber,
            expiryDate: i.expiryDate,
            lineTotal: Number(i.lineTotal),
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/:id/void",
  requireRole("admin", "pharmacist"),
  validate({ params: idParamSchema, body: voidSaleSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const { reason } = req.body as z.infer<typeof voidSaleSchema>;
      const actor = req.user!;

      const result = await db.transaction(async (tx) => {
        const [sale] = await tx
          .select()
          .from(sales)
          .where(eq(sales.id, id))
          .for("update");

        if (!sale) throw notFound("Sale not found");
        if (sale.status === "voided") {
          throw badRequest("Sale has already been voided");
        }

        const items = await tx
          .select()
          .from(saleItems)
          .where(eq(saleItems.saleId, id));

        // Restore deducted base quantities back to each original batch
        for (const item of items) {
          await tx
            .update(productBatches)
            .set({
              qtyRemaining: sql`${productBatches.qtyRemaining} + ${item.baseQtyDeducted}`,
              updatedAt: new Date(),
            })
            .where(eq(productBatches.id, item.batchId));
        }

        const [updatedSale] = await tx
          .update(sales)
          .set({
            status: "voided",
            voidedById: actor.id,
            voidReason: reason,
            voidedAt: new Date(),
          })
          .where(eq(sales.id, id))
          .returning();

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "SALE_VOID",
            target: sale.receiptNo,
            details: `Voided receipt (${reason}); restored ${items.length} batch line(s)`,
          },
          tx
        );

        return updatedSale!;
      });

      res.json({
        data: {
          ...result,
          totalAmount: Number(result.totalAmount),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export const salesRouter = router;
