import type { Request, Response, NextFunction } from "express";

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

  const message = error instanceof Error ? error.message : "Loi may chu.";
  return res.status(500).json({
    message: "Da xay ra loi may chu.",
    ...(process.env.NODE_ENV !== "production" ? { detail: message } : {})
  });
}
