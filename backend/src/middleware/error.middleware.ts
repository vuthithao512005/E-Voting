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
  _next: NextFunction
) {
  console.error(error);

  const message = error instanceof Error ? error.message : "Loi may chu.";
  res.status(500).json({
    message: "Da xay ra loi may chu.",
    ...(process.env.NODE_ENV !== "production" ? { detail: message } : {})
  });
}
