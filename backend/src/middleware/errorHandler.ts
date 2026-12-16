import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/errors.js";

interface PgLikeError {
  code?: string;
  detail?: string;
  constraint?: string;
  cause?: PgLikeError;
}

function extractPgCode(err: unknown): PgLikeError | null {
  if (!err || typeof err !== "object") return null;
  const e = err as PgLikeError;
  if (typeof e.code === "string") return e;
  if (e.cause && typeof e.cause === "object") return extractPgCode(e.cause);
  return null;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request payload",
        details: err.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
    return;
  }

  const pgErr = extractPgCode(err);
  if (pgErr?.code === "23505") {
    res.status(409).json({
      error: {
        code: "UNIQUE_VIOLATION",
        message: "A record with this unique value already exists",
        details: pgErr.constraint ?? pgErr.detail,
      },
    });
    return;
  }

  if (pgErr?.code === "23503") {
    res.status(400).json({
      error: {
        code: "FOREIGN_KEY_VIOLATION",
        message: "Referenced record does not exist",
        details: pgErr.constraint ?? pgErr.detail,
      },
    });
    return;
  }

  if (pgErr?.code === "22P02") {
    res.status(400).json({
      error: {
        code: "INVALID_INPUT_SYNTAX",
        message: "Invalid identifier or value format",
      },
    });
    return;
  }

  console.error("[Unhandled Error]", err);
  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
  });
}
