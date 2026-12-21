import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

function getDatabaseErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }

  return typeof error.code === "string" ? error.code : undefined;
}

export function notFound(req: Request, res: Response) {
  res.status(404).json({
    message: "Khong tim thay API.",
    path: req.originalUrl
  });
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Du lieu gui len khong hop le.",
      errors: error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
  }

  const databaseErrorCode = getDatabaseErrorCode(error);
  if (databaseErrorCode === "P2002") {
    return res.status(409).json({ message: "Du lieu da ton tai." });
  }
  if (databaseErrorCode === "P2025") {
    return res.status(404).json({ message: "Khong tim thay du lieu." });
  }
  if (databaseErrorCode === "P2003") {
    return res.status(409).json({ message: "Du lieu lien ket khong hop le." });
  }

  const detail = error instanceof Error ? error.message : "Loi may chu.";
  return res.status(500).json({
    message: "Da xay ra loi may chu.",
    ...(process.env.NODE_ENV !== "production" ? { detail } : {})
  });
}
