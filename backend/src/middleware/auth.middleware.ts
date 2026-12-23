import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

type TokenPayload = {
  sub: string;
  studentCode: string;
  role: "STUDENT" | "ADMIN";
  exp: number;
};

function isTokenPayload(payload: unknown): payload is TokenPayload {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) return false;
  const value = payload as Record<string, unknown>;
  return (
    typeof value.sub === "string" && value.sub.trim().length > 0 &&
    typeof value.studentCode === "string" && value.studentCode.trim().length > 0 &&
    (value.role === "STUDENT" || value.role === "ADMIN") &&
    typeof value.exp === "number" && Number.isSafeInteger(value.exp) &&
    value.exp > Math.floor(Date.now() / 1000)
  );
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Vui long dang nhap." });
  }

  const authStartedAt = process.hrtime.bigint();
  try {
    const token = header.slice(7);
    const payload: unknown = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (!isTokenPayload(payload)) {
      return res.status(401).json({ message: "Token khong hop le hoac da het han." });
    }

    req.user = {
      id: payload.sub,
      studentCode: payload.studentCode,
      role: payload.role
    };

    const authDurationMs = Number(process.hrtime.bigint() - authStartedAt) / 1_000_000;
    res.setHeader("Server-Timing", `authentication;dur=${authDurationMs.toFixed(2)}`);
    next();
  } catch {
    return res.status(401).json({ message: "Token khong hop le hoac da het han." });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({ message: "Ban khong co quyen thuc hien thao tac nay." });
  }
  next();
}
