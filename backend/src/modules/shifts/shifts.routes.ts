import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { sales, shiftCashEvents, shifts, users } from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { badRequest, conflict, notFound } from "../../lib/errors.js";
import { requireAuth } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });

const openShiftSchema = z.object({
  openingFloat: z.number().nonnegative(),
  note: z.string().max(250).default("Opening register float"),
});

const cashEventSchema = z.object({
  type: z.enum(["Cash-In", "Cash-Out / Drop"]),
  amount: z.number().positive(),
  note: z.string().min(1).max(250).trim(),
});

const closeShiftSchema = z.object({
  actualCash: z.number().nonnegative(),
});

router.get("/current", async (_req, res, next) => {
  try {
    const [shift] = await db
      .select()
      .from(shifts)
      .where(eq(shifts.status, "open"))
      .orderBy(desc(shifts.openedAt))
      .limit(1);

    if (!shift) {
      res.json({ data: null });
      return;
    }

    const events = await db
      .select({
        id: shiftCashEvents.id,
        time: shiftCashEvents.createdAt,
        type: shiftCashEvents.type,
        note: shiftCashEvents.note,
        amount: shiftCashEvents.amount,
        staff: users.name,
      })
      .from(shiftCashEvents)
      .innerJoin(users, eq(shiftCashEvents.staffId, users.id))
      .where(eq(shiftCashEvents.shiftId, shift.id))
      .orderBy(desc(shiftCashEvents.createdAt));

    let expectedCash = 0;
    for (const ev of events) {
      const amt = Number(ev.amount);
      if (ev.type === "Cash-Out / Drop") {
        expectedCash -= amt;
      } else {
        expectedCash += amt;
      }
    }

    res.json({
      data: {
        ...shift,
        openingFloat: Number(shift.openingFloat),
        expectedCash: Math.round(expectedCash * 100) / 100,
        events: events.map((e) => ({ ...e, amount: Number(e.amount) })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/open",
  validate({ body: openShiftSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof openShiftSchema>;
      const actor = req.user!;

      const created = await db.transaction(async (tx) => {
        const existingOpen = await tx
          .select({ id: shifts.id })
          .from(shifts)
          .where(eq(shifts.status, "open"))
          .limit(1);

        if (existingOpen.length > 0) {
          throw conflict("A register shift is already open");
        }

        const [shift] = await tx
          .insert(shifts)
          .values({
            openedById: actor.id,
            openingFloat: input.openingFloat.toFixed(2),
            expectedCash: input.openingFloat.toFixed(2),
            status: "open",
          })
          .returning();

        await tx.insert(shiftCashEvents).values({
          shiftId: shift!.id,
          type: "Opening Float",
          amount: input.openingFloat.toFixed(2),
          note: input.note,
          staffId: actor.id,
        });

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "SHIFT_OPEN",
            target: `Shift ${shift!.id.slice(0, 8)}`,
            details: `Opened shift with float PHP ${input.openingFloat.toFixed(2)}`,
          },
          tx
        );

        return shift!;
      });

      res.status(201).json({
        data: {
          ...created,
          openingFloat: Number(created.openingFloat),
          expectedCash: Number(created.expectedCash),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/:id/cash-events",
  validate({ params: idParamSchema, body: cashEventSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const input = req.body as z.infer<typeof cashEventSchema>;
      const actor = req.user!;

      const [shift] = await db
        .select()
        .from(shifts)
        .where(and(eq(shifts.id, id), eq(shifts.status, "open")))
        .limit(1);

      if (!shift) throw notFound("Open shift not found");

      const [event] = await db
        .insert(shiftCashEvents)
        .values({
          shiftId: shift.id,
          type: input.type,
          amount: input.amount.toFixed(2),
          note: input.note,
          staffId: actor.id,
        })
        .returning();

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "SHIFT_CASH_EVENT",
        target: `Shift ${shift.id.slice(0, 8)}`,
        details: `${input.type}: PHP ${input.amount.toFixed(2)} (${input.note})`,
      });

      res.status(201).json({
        data: {
          ...event!,
          amount: Number(event!.amount),
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/:id/close",
  validate({ params: idParamSchema, body: closeShiftSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const { actualCash } = req.body as z.infer<typeof closeShiftSchema>;
      const actor = req.user!;

      const closed = await db.transaction(async (tx) => {
        const [shift] = await tx
          .select()
          .from(shifts)
          .where(eq(shifts.id, id))
          .for("update");

        if (!shift) throw notFound("Shift not found");
        if (shift.status === "closed") {
          throw badRequest("Shift is already closed");
        }

        const events = await tx
          .select()
          .from(shiftCashEvents)
          .where(eq(shiftCashEvents.shiftId, id));

        let expectedCash = 0;
        for (const ev of events) {
          const amt = Number(ev.amount);
          expectedCash += ev.type === "Cash-Out / Drop" ? -amt : amt;
        }
        expectedCash = Math.round(expectedCash * 100) / 100;
        const variance = Math.round((actualCash - expectedCash) * 100) / 100;

        const shiftSales = await tx
          .select()
          .from(sales)
          .where(and(eq(sales.shiftId, id), eq(sales.status, "paid")));

        const zReading = {
          transactionCount: shiftSales.length,
          grossSales: shiftSales.reduce(
            (s, r) => s + Number(r.totalAmount),
            0
          ),
          vatableSales: shiftSales.reduce(
            (s, r) => s + Number(r.vatableSales),
            0
          ),
          vatAmount: shiftSales.reduce((s, r) => s + Number(r.vatAmount), 0),
          vatExemptSales: shiftSales.reduce(
            (s, r) => s + Number(r.vatExemptSales),
            0
          ),
          discountAmount: shiftSales.reduce(
            (s, r) => s + Number(r.discountAmount),
            0
          ),
        };

        const [updated] = await tx
          .update(shifts)
          .set({
            closedById: actor.id,
            closedAt: new Date(),
            expectedCash: expectedCash.toFixed(2),
            actualCash: actualCash.toFixed(2),
            variance: variance.toFixed(2),
            status: "closed",
          })
          .where(eq(shifts.id, id))
          .returning();

        await recordAuditLog(
          {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.role,
            action: "SHIFT_CLOSE",
            target: `Shift ${shift.id.slice(0, 8)}`,
            details: `Closed shift — Expected PHP ${expectedCash.toFixed(2)}, Actual PHP ${actualCash.toFixed(2)}, Variance PHP ${variance.toFixed(2)}`,
          },
          tx
        );

        return {
          shift: {
            ...updated!,
            openingFloat: Number(updated!.openingFloat),
            expectedCash,
            actualCash,
            variance,
          },
          zReading,
        };
      });

      res.json({ data: closed });
    } catch (err) {
      next(err);
    }
  }
);

export const shiftsRouter = router;
