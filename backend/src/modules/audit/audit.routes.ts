import { Router } from "express";
import { desc } from "drizzle-orm";
import { db } from "../../db/index.js";
import { auditLogs } from "../../db/schema.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole("admin", "pharmacist"));

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(
      Number.parseInt(String(req.query.limit ?? "100"), 10) || 100,
      500
    );

    const rows = await db
      .select({
        id: auditLogs.id,
        timestamp: auditLogs.createdAt,
        actor: auditLogs.actorName,
        role: auditLogs.actorRole,
        action: auditLogs.action,
        target: auditLogs.target,
        details: auditLogs.details,
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

export const auditRouter = router;
