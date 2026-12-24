import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

export interface StaffAuthedRequest extends Request {
  staff?: { id: string; staffId: string; role: string };
}

export function requireStaff(req: StaffAuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    res.status(401).json({ message: "Not authenticated." });
    return;
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
    if (payload.kind !== "staff") throw new Error("Invalid token kind");
    req.staff = {
      id: String(payload.sub),
      staffId: String(payload.staffId),
      role: String(payload.role),
    };
    next();
  } catch {
    res.status(401).json({ message: "Session expired. Please log in again." });
  }
}
