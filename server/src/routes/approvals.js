import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { audit } from '../middleware/audit.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const approvalsRouter = Router();
approvalsRouter.use(requireAuth);

approvalsRouter.get('/', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT a.*,
      CASE WHEN a.entity_type = 'post' THEN row_to_json(p.*) ELSE NULL END AS post
     FROM approvals a
     LEFT JOIN queued_posts p ON p.id = a.entity_id AND a.entity_type = 'post'
     WHERE a.tenant_id = $1
     ORDER BY a.created_at DESC`,
    [req.tenantId]
  );
  res.json({ approvals: result.rows });
}));

approvalsRouter.post('/:id/review', asyncHandler(async (req, res) => {
  const body = z.object({
    status: z.enum(['approved', 'rejected']),
    comments: z.string().optional()
  }).parse(req.body);

  const approval = await query('SELECT * FROM approvals WHERE id = $1 AND tenant_id = $2', [req.params.id, req.tenantId]);
  if (!approval.rowCount) return res.status(404).json({ error: 'Approval not found' });

  const result = await query(
    `UPDATE approvals SET status = $1, comments = $2, reviewed_by = $3, reviewed_at = NOW()
     WHERE id = $4 AND tenant_id = $5 RETURNING *`,
    [body.status, body.comments || null, req.user.id, req.params.id, req.tenantId]
  );

  if (approval.rows[0].entity_type === 'post') {
    await query(
      `UPDATE queued_posts SET status = $1, approval_notes = $2, updated_at = NOW()
       WHERE id = $3 AND tenant_id = $4`,
      [body.status === 'approved' ? 'scheduled' : 'draft', body.comments || null, approval.rows[0].entity_id, req.tenantId]
    );
  }

  await audit(req, body.status, 'approval', req.params.id, body);
  res.json({ approval: result.rows[0] });
}));
