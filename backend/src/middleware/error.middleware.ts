import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

function getDatabaseErrorCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }

  return typeof error.code === "string" ? error.code : undefined;
}

function getBodyParserErrorType(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("type" in error)) return undefined;
  return typeof error.type === "string" ? error.type : undefined;
}

export function notFound(req: Request, res: Response) {
  res.status(404).json({
    message: "Khong tim thay API.",
    path: req.originalUrl
  });
}

export function errorHandler(
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof ZodError) {
    console.warn("Request validation failed.");
    return res.status(400).json({
      message: "Du lieu gui len khong hop le.",
      errors: error.issues.map(issue => ({
        field: issue.path.join("."),
        message: issue.message
      }))
    });
  }

  const bodyParserErrorType = getBodyParserErrorType(error);
  if (bodyParserErrorType === "entity.too.large") {
    return res.status(413).json({ message: "Dung luong request vuot qua gioi han 1 MB." });
  }
  if (bodyParserErrorType === "entity.parse.failed") {
    return res.status(400).json({ message: "Noi dung JSON khong hop le." });
  }
  if (bodyParserErrorType === "encoding.unsupported" || bodyParserErrorType === "charset.unsupported") {
    return res.status(415).json({ message: "Ma hoa noi dung request khong duoc ho tro." });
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

  const errorDetails = error instanceof Error
    ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      }
    : { value: String(error) };
  const requestId = typeof req.header === "function"
    ? req.header("x-request-id") || undefined
    : undefined;

  // Ghi log ở phía máy chủ để có thể truy vết lỗi 500 mà không trả chi tiết nội bộ cho trình duyệt.
  console.error("[API_ERROR]", {
    requestId,
    method: req.method,
    path: req.path,
    ...errorDetails
  });
  const detail = error instanceof Error ? error.message : "Loi may chu.";
  return res.status(500).json({
    message: "Da xay ra loi may chu.",
    ...(process.env.NODE_ENV !== "production" ? { detail } : {})
  });
}
