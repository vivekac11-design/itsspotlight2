import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
export type RoleName = "SUPER_ADMIN" | "CREATIVE_MODERATOR" | "INVENTORY_MANAGER" | "MEDIA_VENDOR" | "CUSTOMER" | "AI_AGENT";
export interface AuthUser { userId: string; role: RoleName; vendorId?: string | null; mfaVerified?: boolean; }
declare global { namespace Express { interface Request { user?: AuthUser; } } }

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Missing bearer token" });
  const token = header.slice(7);
  if (process.env.AI_AGENT_SERVICE_TOKEN && token === process.env.AI_AGENT_SERVICE_TOKEN) {
    req.user = { userId: "00000000-0000-0000-0000-000000000000", role: "AI_AGENT", vendorId: null };
    return next();
  }
  try { req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as AuthUser; return next(); }
  catch { return res.status(401).json({ error: "Invalid or expired token" }); }
}
