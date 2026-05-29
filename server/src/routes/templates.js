import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const templatesRouter = Router();
templatesRouter.use(requireAuth);

templatesRouter.get('/', asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT * FROM content_templates WHERE tenant_id = $1 ORDER BY industry, channel, name',
    [req.tenantId]
  );
  res.json({ templates: result.rows });
}));

templatesRouter.post('/', asyncHandler(async (req, res) => {
  const body = z.object({
    name: z.string().min(2),
    industry: z.string().min(2),
    channel: z.enum(['instagram', 'linkedin']),
    format: z.string().min(2),
    caption_template: z.string().min(5),
    visual_prompt: z.string().optional(),
    variables: z.array(z.string()).default([])
  }).parse(req.body);

  const result = await query(
    `INSERT INTO content_templates (tenant_id, name, industry, channel, format, caption_template, visual_prompt, variables)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
    [req.tenantId, body.name, body.industry, body.channel, body.format, body.caption_template, body.visual_prompt || null, body.variables]
  );
  res.status(201).json({ template: result.rows[0] });
}));
