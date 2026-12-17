import { Router } from "express";
import argon2 from "argon2";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../db/index.js";
import { users } from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { notFound } from "../../lib/errors.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

const idParamSchema = z.object({ id: z.string().uuid() });

const createUserSchema = z.object({
  name: z.string().min(2).max(120).trim(),
  username: z
    .string()
    .min(2)
    .max(60)
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]+$/, "Username may only contain letters, numbers, ., _, -")
    .optional(),
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(6).max(128),
  role: z.enum(["admin", "pharmacist", "cashier"]),
  pin: z
    .string()
    .regex(/^\d{4}$/, "PIN must be 4 digits")
    .optional(),
});

const updateUserSchema = z.object({
  name: z.string().min(2).max(120).trim().optional(),
  username: z
    .string()
    .min(2)
    .max(60)
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9._-]+$/, "Username may only contain letters, numbers, ., _, -")
    .nullable()
    .optional(),
  role: z.enum(["admin", "pharmacist", "cashier"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  pin: z
    .string()
    .regex(/^\d{4}$/, "PIN must be 4 digits")
    .nullable()
    .optional(),
  pinEnabled: z.boolean().optional(),
});

router.get("/", async (_req, res, next) => {
  try {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        username: users.username,
        email: users.email,
        role: users.role,
        pinEnabled: users.pinEnabled,
        lastActive: users.lastActiveAt,
        status: users.status,
      })
      .from(users)
      .orderBy(asc(users.name));

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  validate({ body: createUserSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof createUserSchema>;
      const actor = req.user!;

      const passwordHash = await argon2.hash(input.password);
      const pinHash = input.pin ? await argon2.hash(input.pin) : null;

      const [created] = await db
        .insert(users)
        .values({
          name: input.name,
          username: input.username ?? null,
          email: input.email,
          passwordHash,
          pinHash,
          pinEnabled: Boolean(pinHash),
          role: input.role,
          status: "active",
        })
        .returning({
          id: users.id,
          name: users.name,
          username: users.username,
          email: users.email,
          role: users.role,
          pinEnabled: users.pinEnabled,
          status: users.status,
        });

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "USER_CREATE",
        target: created!.email,
        details: `Created ${created!.role} account`,
      });

      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  "/:id",
  validate({ params: idParamSchema, body: updateUserSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const input = req.body as z.infer<typeof updateUserSchema>;
      const actor = req.user!;

      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      if (!existing) throw notFound("User not found");

      const updateValues: Partial<typeof users.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (input.name !== undefined) updateValues.name = input.name;
      if (input.username !== undefined) updateValues.username = input.username;
      if (input.role !== undefined) updateValues.role = input.role;
      if (input.status !== undefined) updateValues.status = input.status;
      if (input.pinEnabled !== undefined) {
        updateValues.pinEnabled = input.pinEnabled;
      }
      if (input.pin !== undefined) {
        updateValues.pinHash = input.pin ? await argon2.hash(input.pin) : null;
        if (input.pinEnabled === undefined) {
          updateValues.pinEnabled = Boolean(input.pin);
        }
      }

      const [updated] = await db
        .update(users)
        .set(updateValues)
        .where(eq(users.id, id))
        .returning({
          id: users.id,
          name: users.name,
          username: users.username,
          email: users.email,
          role: users.role,
          pinEnabled: users.pinEnabled,
          status: users.status,
        });

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "USER_UPDATE",
        target: updated!.email,
        details: `Updated staff account (${updated!.role}, ${updated!.status})`,
      });

      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  }
);

export const usersRouter = router;
