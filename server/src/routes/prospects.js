import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { audit } from '../middleware/audit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { linkedinService } from '../services/linkedinService.js';

export const prospectsRouter = Router();
prospectsRouter.use(requireAuth);

const prospectSchema = z.object({
  client_id: z.string().uuid().optional().nullable(),
  full_name: z.string().min(2),
  company: z.string().min(2),
  title: z.string().min(2),
  industry: z.string().min(2),
  linkedin_url: z.string().url().optional().or(z.literal('')).nullable(),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  role_category: z.string().min(2),
  consent_source: z.string().default('import'),
  metadata: z.record(z.any()).default({})
});

prospectsRouter.get('/', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT p.*, c.name AS client_name
     FROM prospects p
     LEFT JOIN clients c ON c.id = p.client_id
     WHERE p.tenant_id = $1
     ORDER BY p.score DESC, p.created_at DESC`,
    [req.tenantId]
  );
  res.json({ prospects: result.rows });
}));

prospectsRouter.post('/', asyncHandler(async (req, res) => {
  const body = prospectSchema.parse(req.body);
  const score = linkedinService.scoreProspect(body);
  const result = await query(
    `INSERT INTO prospects (tenant_id, client_id, full_name, company, title, industry, linkedin_url, email, role_category, score, consent_source, metadata)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
    [req.tenantId, body.client_id || null, body.full_name, body.company, body.title, body.industry, body.linkedin_url || null, body.email || null, body.role_category, score, body.consent_source, body.metadata]
  );
  await audit(req, 'created', 'prospect', result.rows[0].id, body);
  res.status(201).json({ prospect: result.rows[0] });
}));

prospectsRouter.post('/bulk-import', asyncHandler(async (req, res) => {
  const body = z.object({ prospects: z.array(prospectSchema).min(1).max(500) }).parse(req.body);
  const created = [];
  for (const prospect of body.prospects) {
    const score = linkedinService.scoreProspect(prospect);
    const result = await query(
      `INSERT INTO prospects (tenant_id, client_id, full_name, company, title, industry, linkedin_url, email, role_category, score, consent_source, metadata)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [req.tenantId, prospect.client_id || null, prospect.full_name, prospect.company, prospect.title, prospect.industry, prospect.linkedin_url || null, prospect.email || null, prospect.role_category, score, prospect.consent_source, prospect.metadata]
    );
    created.push(result.rows[0]);
  }
  await audit(req, 'bulk_imported', 'prospect', null, { count: created.length });
  res.status(201).json({ prospects: created });
}));
