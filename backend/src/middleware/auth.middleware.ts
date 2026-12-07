import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

type TokenPayload = {
  sub: string;
  studentCode: string;
  role: "STUDENT" | "ADMIN";
};

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Vui long dang nhap." });
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;

    req.user = {
      id: payload.sub,
      studentCode: payload.studentCode,
      role: payload.role
    };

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
