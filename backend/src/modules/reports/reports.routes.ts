import { Router } from "express";
import { and, eq, gte, gt } from "drizzle-orm";
import { db } from "../../db/index.js";
import {
  pharmacySettings,
  productBatches,
  products,
  sales,
} from "../../db/schema.js";
import { classifyExpiryBucket } from "../../lib/expiry.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/dashboard", async (_req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    const [settings] = await db.select().from(pharmacySettings).limit(1);
    const thresholds = {
      criticalDays: settings?.expiryCriticalDays ?? 30,
      warningDays: settings?.expiryWarningDays ?? 90,
    };

    const [todaySales, allProducts, activeBatches] = await Promise.all([
      db
        .select()
        .from(sales)
        .where(
          and(eq(sales.status, "paid"), gte(sales.createdAt, startOfToday))
        ),
      db.select().from(products).where(eq(products.isActive, true)),
      db
        .select()
        .from(productBatches)
        .where(gt(productBatches.qtyRemaining, 0)),
    ]);

    const todayRevenue = todaySales.reduce(
      (sum, s) => sum + Number(s.totalAmount),
      0
    );
    const todayVat = todaySales.reduce((sum, s) => sum + Number(s.vatAmount), 0);
    const todayDiscounts = todaySales.reduce(
      (sum, s) => sum + Number(s.discountAmount),
      0
    );

    const sellableStockByProduct = new Map<string, number>();
    let expiredBatches = 0;
    let criticalBatches = 0;
    let warningBatches = 0;
    let quarantinedBatches = 0;

    for (const batch of activeBatches) {
      const { daysLeft, bucket } = classifyExpiryBucket(
        batch.expiryDate,
        batch.isQuarantined,
        thresholds
      );
      if (bucket === "expired") expiredBatches += 1;
      else if (bucket === "critical") criticalBatches += 1;
      else if (bucket === "warning") warningBatches += 1;
      else if (bucket === "quarantined") quarantinedBatches += 1;

      if (!batch.isQuarantined && daysLeft > 0) {
        sellableStockByProduct.set(
          batch.productId,
          (sellableStockByProduct.get(batch.productId) ?? 0) + batch.qtyRemaining
        );
      }
    }

    let lowStockCount = 0;
    for (const p of allProducts) {
      const stock = sellableStockByProduct.get(p.id) ?? 0;
      if (stock <= p.reorderLevel) lowStockCount += 1;
    }

    res.json({
      data: {
        todayRevenue: Math.round(todayRevenue * 100) / 100,
        todayTransactions: todaySales.length,
        todayVat: Math.round(todayVat * 100) / 100,
        todayDiscounts: Math.round(todayDiscounts * 100) / 100,
        totalProducts: allProducts.length,
        lowStockCount,
        expiryAlerts: {
          expired: expiredBatches,
          critical: criticalBatches,
          warning: warningBatches,
          quarantined: quarantinedBatches,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get("/sales-summary", async (req, res, next) => {
  try {
    const days = Math.min(
      Number.parseInt(String(req.query.days ?? "30"), 10) || 30,
      365
    );
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select()
      .from(sales)
      .where(and(eq(sales.status, "paid"), gte(sales.createdAt, since)));

    const totals = {
      transactionCount: rows.length,
      totalSales: 0,
      vatableSales: 0,
      vatAmount: 0,
      vatExemptSales: 0,
      discountAmount: 0,
      byPaymentMethod: {} as Record<string, number>,
      byDiscountType: {} as Record<string, number>,
    };

    for (const s of rows) {
      const amt = Number(s.totalAmount);
      totals.totalSales += amt;
      totals.vatableSales += Number(s.vatableSales);
      totals.vatAmount += Number(s.vatAmount);
      totals.vatExemptSales += Number(s.vatExemptSales);
      totals.discountAmount += Number(s.discountAmount);
      totals.byPaymentMethod[s.paymentMethod] =
        (totals.byPaymentMethod[s.paymentMethod] ?? 0) + amt;
      totals.byDiscountType[s.discountType] =
        (totals.byDiscountType[s.discountType] ?? 0) + amt;
    }

    res.json({
      data: {
        ...totals,
        totalSales: Math.round(totals.totalSales * 100) / 100,
        vatableSales: Math.round(totals.vatableSales * 100) / 100,
        vatAmount: Math.round(totals.vatAmount * 100) / 100,
        vatExemptSales: Math.round(totals.vatExemptSales * 100) / 100,
        discountAmount: Math.round(totals.discountAmount * 100) / 100,
      },
    });
  } catch (err) {
    next(err);
  }
});

export const reportsRouter = router;
