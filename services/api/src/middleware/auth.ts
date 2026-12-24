import { NextFunction, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AuthedRequest } from "../types/auth";

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Not authenticated." });
  try {
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    req.auth = { userId: String(payload.sub), accountId: String(payload.acc) };
    next();
  } catch {
    res.status(401).json({ message: "Session expired. Please log in again." });
  }
}
