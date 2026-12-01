import { Request, Response, NextFunction } from "express";
import { pool } from "../config/db";

export function requirePermission(permissionCode: string, requireMfa = false) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: "Unauthenticated" });
    if (permissionCode === "creative:approve" && !["SUPER_ADMIN", "CREATIVE_MODERATOR"].includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden: only authorized administrators may approve creatives" });
    }
    if (requireMfa && !req.user.mfaVerified) {
      return res.status(403).json({ error: "MFA verification required" });
    }
    const { rows } = await pool.query(
      `SELECT 1 FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id WHERE r.name = $1 AND p.code = $2 LIMIT 1`,
      [req.user.role, permissionCode]
    );
    if (!rows.length) return res.status(403).json({ error: `Missing permission: ${permissionCode}` });
    return next();
  };
}
