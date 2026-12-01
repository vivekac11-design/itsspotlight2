import { Router } from "express";
import { z } from "zod";
import { withTransaction } from "../config/db";
import { requireAuth } from "../middleware/auth";
import { requirePermission } from "../middleware/rbacAndMfa";

const router = Router();
const decisionSchema = z.object({
  versionId: z.string().uuid(),
  decision: z.enum(["APPROVED", "CHANGES_REQUESTED", "REJECTED"]),
  customerFeedback: z.string().min(3),
  internalNotes: z.string().optional(),
});

router.post("/:creativeId/decision", requireAuth, requirePermission("creative:approve", true), async (req, res) => {
  const parsed = decisionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  try {
    const result = await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO creative_approvals (creative_upload_id, creative_version_id, admin_user_id, decision, customer_feedback, internal_notes) VALUES ($1,$2,$3,$4,$5,$6)`,
        [req.params.creativeId, d.versionId, req.user!.userId, d.decision, d.customerFeedback, d.internalNotes || null]
      );
      const upd = await client.query(`UPDATE creative_uploads SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *`, [d.decision, req.params.creativeId]);
      return upd.rows[0];
    });
    return res.json(result);
  } catch (err: any) { return res.status(500).json({ error: err.message }); }
});
export default router;
