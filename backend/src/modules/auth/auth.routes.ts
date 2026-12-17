import { Router } from "express";
import argon2 from "argon2";
import { eq, or } from "drizzle-orm";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { db } from "../../db/index.js";
import { users } from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { unauthorized } from "../../lib/errors.js";
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      code: "RATE_LIMITED",
      message: "Too many sign-in attempts. Please try again later.",
    },
  },
});

const loginSchema = z
  .object({
    identifier: z.string().trim().min(1).toLowerCase().optional(),
    email: z.string().trim().min(1).toLowerCase().optional(),
    password: z.string().min(1),
  })
  .refine((data) => Boolean(data.identifier || data.email), {
    message: "Username or email is required",
    path: ["identifier"],
  });

const pinLoginSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, "PIN must be exactly 4 digits"),
  email: z.string().email().trim().toLowerCase().optional(),
});

router.post(
  "/login",
  authLimiter,
  validate({ body: loginSchema }),
  async (req, res, next) => {
    try {
      const { identifier, email, password } = req.body as z.infer<
        typeof loginSchema
      >;
      const loginId = (identifier ?? email ?? "").trim().toLowerCase();

      const [user] = await db
        .select()
        .from(users)
        .where(or(eq(users.email, loginId), eq(users.username, loginId)))
        .limit(1);

      if (!user || user.status !== "active") {
        throw unauthorized("Invalid username/email or password");
      }

      const valid = await argon2.verify(user.passwordHash, password);
      if (!valid) {
        throw unauthorized("Invalid username/email or password");
      }

      await db
        .update(users)
        .set({ lastActiveAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, user.id));

      const authUser = {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
      };
      const token = signAuthToken(authUser);
      setAuthCookie(res, token);

      await recordAuditLog({
        actorId: user.id,
        actorName: user.name,
        actorRole: user.role,
        action: "AUTH_LOGIN",
        target: user.username ?? user.email,
        details: "Signed in via username/email & password",
      });

      res.json({ user: authUser, token });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  "/pin-login",
  authLimiter,
  validate({ body: pinLoginSchema }),
  async (req, res, next) => {
    try {
      const { pin, email } = req.body as z.infer<typeof pinLoginSchema>;

      const candidates = email
        ? await db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1)
        : await db
            .select()
            .from(users)
            .where(eq(users.pinEnabled, true));

      let matched: (typeof candidates)[number] | null = null;
      for (const candidate of candidates) {
        if (
          candidate.status === "active" &&
          candidate.pinEnabled &&
          candidate.pinHash
        ) {
          const ok = await argon2.verify(candidate.pinHash, pin);
          if (ok) {
            matched = candidate;
            break;
          }
        }
      }

      if (!matched) {
        throw unauthorized("Invalid 4-digit PIN");
      }

      await db
        .update(users)
        .set({ lastActiveAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, matched.id));

      const authUser = {
        id: matched.id,
        name: matched.name,
        username: matched.username,
        email: matched.email,
        role: matched.role,
      };
      const token = signAuthToken(authUser);
      setAuthCookie(res, token);

      await recordAuditLog({
        actorId: matched.id,
        actorName: matched.name,
        actorRole: matched.role,
        action: "AUTH_PIN_UNLOCK",
        target: matched.email,
        details: "Unlocked POS terminal via 4-digit PIN",
      });

      res.json({ user: authUser, token });
    } catch (err) {
      next(err);
    }
  }
);

router.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export const authRouter = router;
