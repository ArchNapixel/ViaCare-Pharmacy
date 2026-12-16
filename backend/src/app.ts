import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { sql } from "drizzle-orm";
import { env } from "./config/env.js";
import { db } from "./db/index.js";
import { isObjectStorageConfigured } from "./lib/storage.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { adjustmentsRouter } from "./modules/adjustments/adjustments.routes.js";
import { auditRouter } from "./modules/audit/audit.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { batchesRouter } from "./modules/batches/batches.routes.js";
import { expiryRouter } from "./modules/expiry/expiry.routes.js";
import { filesRouter } from "./modules/files/files.routes.js";
import { posRouter } from "./modules/pos/pos.routes.js";
import { productsRouter } from "./modules/products/products.routes.js";
import { reportsRouter } from "./modules/reports/reports.routes.js";
import { salesRouter } from "./modules/sales/sales.routes.js";
import { settingsRouter } from "./modules/settings/settings.routes.js";
import { shiftsRouter } from "./modules/shifts/shifts.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(",").map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: "15mb" }));
  app.use(cookieParser());
  app.use(
    pinoHttp({
      level: env.NODE_ENV === "production" ? "info" : "debug",
      autoLogging: env.NODE_ENV !== "test",
    })
  );

  app.get("/health", async (_req, res, next) => {
    try {
      const dbResult = await db.execute(sql`SELECT 1 AS ok, current_database() AS db`);
      res.json({
        status: "ok",
        service: "viacare-pharmacy-backend",
        postgres: dbResult.rows[0] ?? { ok: 1 },
        objectStorage: {
          configured: isObjectStorageConfigured(),
          bucket: env.NEON_STORAGE_BUCKET,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/products", productsRouter);
  app.use("/api/v1/batches", batchesRouter);
  app.use("/api/v1/expiry", expiryRouter);
  app.use("/api/v1/pos", posRouter);
  app.use("/api/v1/sales", salesRouter);
  app.use("/api/v1/shifts", shiftsRouter);
  app.use("/api/v1/adjustments", adjustmentsRouter);
  app.use("/api/v1/reports", reportsRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/settings", settingsRouter);
  app.use("/api/v1/audit-logs", auditRouter);
  app.use("/api/v1/files", filesRouter);

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Route not found",
      },
    });
  });

  app.use(errorHandler);

  return app;
}
