import crypto from "node:crypto";
import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { env } from "../../config/env.js";
import { db } from "../../db/index.js";
import { pharmacyFiles } from "../../db/schema.js";
import { recordAuditLog } from "../../lib/audit.js";
import { badRequest, notFound } from "../../lib/errors.js";
import { getStorageClient } from "../../lib/storage.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";

const router = Router();
router.use(requireAuth);

const idParamSchema = z.object({ id: z.string().uuid() });

const uploadFileSchema = z.object({
  fileName: z.string().min(1).max(200).trim(),
  contentType: z.string().min(1).max(120).default("application/octet-stream"),
  contentBase64: z.string().min(1),
  entityType: z
    .enum(["general", "product", "prescription", "receipt"])
    .default("general"),
  entityId: z.string().uuid().optional(),
});

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
}

router.get("/", async (req, res, next) => {
  try {
    const entityType =
      typeof req.query.entityType === "string"
        ? req.query.entityType
        : undefined;
    const entityId =
      typeof req.query.entityId === "string" ? req.query.entityId : undefined;

    const conditions = [];
    if (entityType) conditions.push(eq(pharmacyFiles.entityType, entityType));
    if (entityId) conditions.push(eq(pharmacyFiles.entityId, entityId));

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(pharmacyFiles)
            .where(and(...conditions))
            .orderBy(desc(pharmacyFiles.createdAt))
        : await db
            .select()
            .from(pharmacyFiles)
            .orderBy(desc(pharmacyFiles.createdAt))
            .limit(100);

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

router.post(
  "/",
  validate({ body: uploadFileSchema }),
  async (req, res, next) => {
    try {
      const input = req.body as z.infer<typeof uploadFileSchema>;
      const actor = req.user!;
      const buffer = Buffer.from(input.contentBase64, "base64");

      if (buffer.length === 0) {
        throw badRequest("Uploaded file content is empty");
      }
      if (buffer.length > 10 * 1024 * 1024) {
        throw badRequest("File exceeds 10 MB upload limit");
      }

      const safeName = sanitizeFileName(input.fileName);
      const objectKey = `${input.entityType}/${crypto.randomUUID()}-${safeName}`;
      const files = getStorageClient();

      await files.upload(objectKey, buffer, {
        contentType: input.contentType,
      });

      const [record] = await db
        .insert(pharmacyFiles)
        .values({
          bucket: env.NEON_STORAGE_BUCKET,
          objectKey,
          fileName: input.fileName,
          contentType: input.contentType,
          sizeBytes: buffer.length,
          entityType: input.entityType,
          entityId: input.entityId ?? null,
          uploadedById: actor.id,
        })
        .returning();

      const presignedUrl = await files.url(objectKey, { expiresIn: 3600 });

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "FILE_UPLOAD",
        target: objectKey,
        details: `Uploaded ${input.fileName} (${buffer.length} bytes)`,
      });

      res.status(201).json({
        data: {
          ...record,
          presignedUrl,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  "/:id/url",
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const [record] = await db
        .select()
        .from(pharmacyFiles)
        .where(eq(pharmacyFiles.id, id))
        .limit(1);

      if (!record) throw notFound("File not found");

      const files = getStorageClient();
      const presignedUrl = await files.url(record.objectKey, {
        expiresIn: 3600,
      });

      res.json({
        data: {
          id: record.id,
          objectKey: record.objectKey,
          fileName: record.fileName,
          contentType: record.contentType,
          presignedUrl,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get(
  "/:id/download",
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const [record] = await db
        .select()
        .from(pharmacyFiles)
        .where(eq(pharmacyFiles.id, id))
        .limit(1);

      if (!record) throw notFound("File not found");

      const files = getStorageClient();
      const downloaded = await files.download(record.objectKey);
      const bytes = Buffer.from(await downloaded.arrayBuffer());

      res.setHeader("Content-Type", record.contentType);
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${sanitizeFileName(record.fileName)}"`
      );
      res.send(bytes);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  "/:id",
  requireRole("admin", "pharmacist"),
  validate({ params: idParamSchema }),
  async (req, res, next) => {
    try {
      const { id } = req.params as z.infer<typeof idParamSchema>;
      const actor = req.user!;

      const [record] = await db
        .select()
        .from(pharmacyFiles)
        .where(eq(pharmacyFiles.id, id))
        .limit(1);

      if (!record) throw notFound("File not found");

      const files = getStorageClient();
      await files.delete(record.objectKey);
      await db.delete(pharmacyFiles).where(eq(pharmacyFiles.id, id));

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.role,
        action: "FILE_DELETE",
        target: record.objectKey,
        details: `Deleted ${record.fileName}`,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

export const filesRouter = router;
