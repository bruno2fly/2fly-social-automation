import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { audit } from '../middleware/audit.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const clientsRouter = Router();
clientsRouter.use(requireAuth);

const clientSchema = z.object({
  name: z.string().min(2),
  industry: z.string().min(2),
  timezone: z.string().default('America/New_York'),
  brand_voice: z.string().default('professional'),
  brand_colors: z.array(z.string()).default([]),
  instagram_account: z.record(z.any()).default({}),
  linkedin_profile: z.record(z.any()).default({}),
  approval_required: z.boolean().default(true),
  status: z.enum(['active', 'paused', 'archived']).default('active')
});

clientsRouter.get('/', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT c.*,
      (SELECT COUNT(*)::int FROM queued_posts p WHERE p.client_id = c.id) AS post_count,
      (SELECT COUNT(*)::int FROM prospects pr WHERE pr.client_id = c.id) AS prospect_count
     FROM clients c
     WHERE c.tenant_id = $1
     ORDER BY c.created_at DESC`,
    [req.tenantId]
  );
  res.json({ clients: result.rows });
}));

clientsRouter.post('/', asyncHandler(async (req, res) => {
  const body = clientSchema.parse(req.body);
  const result = await query(
    `INSERT INTO clients (tenant_id, name, industry, timezone, brand_voice, brand_colors, instagram_account, linkedin_profile, approval_required, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
    [req.tenantId, body.name, body.industry, body.timezone, body.brand_voice, body.brand_colors, body.instagram_account, body.linkedin_profile, body.approval_required, body.status]
  );
  await audit(req, 'created', 'client', result.rows[0].id, body);
  res.status(201).json({ client: result.rows[0] });
}));

clientsRouter.patch('/:id', asyncHandler(async (req, res) => {
  const body = clientSchema.partial().parse(req.body);
  const existing = await query('SELECT * FROM clients WHERE id = $1 AND tenant_id = $2', [req.params.id, req.tenantId]);
  if (!existing.rowCount) return res.status(404).json({ error: 'Client not found' });

  const next = { ...existing.rows[0], ...body };
  const result = await query(
    `UPDATE clients SET name=$1, industry=$2, timezone=$3, brand_voice=$4, brand_colors=$5,
      instagram_account=$6, linkedin_profile=$7, approval_required=$8, status=$9
     WHERE id=$10 AND tenant_id=$11 RETURNING *`,
    [next.name, next.industry, next.timezone, next.brand_voice, next.brand_colors, next.instagram_account, next.linkedin_profile, next.approval_required, next.status, req.params.id, req.tenantId]
  );
  await audit(req, 'updated', 'client', req.params.id, body);
  res.json({ client: result.rows[0] });
}));
