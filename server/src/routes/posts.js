import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { audit } from '../middleware/audit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { renderTemplate } from '../utils/renderTemplate.js';
import { instagramService } from '../services/instagramService.js';

export const postsRouter = Router();
postsRouter.use(requireAuth);

postsRouter.get('/', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT p.*, c.name AS client_name, c.industry
     FROM queued_posts p
     JOIN clients c ON c.id = p.client_id
     WHERE p.tenant_id = $1
     ORDER BY p.scheduled_at ASC`,
    [req.tenantId]
  );
  res.json({ posts: result.rows });
}));

postsRouter.get('/schedule/recommendations/:clientId', asyncHandler(async (req, res) => {
  const events = await query(
    `SELECT occurred_at, value FROM analytics_events
     WHERE tenant_id = $1 AND client_id = $2 AND channel = 'instagram'
       AND event_type IN ('like', 'comment', 'share', 'save')
       AND occurred_at > NOW() - INTERVAL '90 days'`,
    [req.tenantId, req.params.clientId]
  );
  res.json({ recommendedTimes: instagramService.optimizeSchedule(events.rows) });
}));

postsRouter.post('/', asyncHandler(async (req, res) => {
  const body = z.object({
    client_id: z.string().uuid(),
    template_id: z.string().uuid().optional().nullable(),
    channel: z.enum(['instagram', 'linkedin']).default('instagram'),
    caption: z.string().optional(),
    variables: z.record(z.any()).default({}),
    media_url: z.string().url().optional().or(z.literal('')).nullable(),
    scheduled_at: z.string().datetime(),
    status: z.enum(['draft', 'pending_approval', 'approved', 'scheduled']).default('pending_approval')
  }).parse(req.body);

  const client = await query('SELECT * FROM clients WHERE id = $1 AND tenant_id = $2', [body.client_id, req.tenantId]);
  if (!client.rowCount) return res.status(404).json({ error: 'Client not found' });

  let caption = body.caption;
  if (!caption && body.template_id) {
    const template = await query('SELECT caption_template FROM content_templates WHERE id = $1 AND tenant_id = $2', [body.template_id, req.tenantId]);
    caption = renderTemplate(template.rows[0]?.caption_template || '', body.variables);
  }
  if (!caption) return res.status(400).json({ error: 'Caption or valid template required' });

  const status = client.rows[0].approval_required && body.status === 'scheduled' ? 'pending_approval' : body.status;
  const result = await query(
    `INSERT INTO queued_posts (tenant_id, client_id, template_id, channel, caption, media_url, scheduled_at, status, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [req.tenantId, body.client_id, body.template_id || null, body.channel, caption, body.media_url || null, body.scheduled_at, status, req.user.id]
  );

  if (status === 'pending_approval') {
    await query(
      `INSERT INTO approvals (tenant_id, entity_type, entity_id, requested_by)
       VALUES ($1, 'post', $2, $3)`,
      [req.tenantId, result.rows[0].id, req.user.id]
    );
  }

  await audit(req, 'created', 'post', result.rows[0].id, body);
  res.status(201).json({ post: result.rows[0] });
}));

postsRouter.post('/:id/publish-now', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT p.*, row_to_json(c.*) AS client
     FROM queued_posts p JOIN clients c ON c.id = p.client_id
     WHERE p.id = $1 AND p.tenant_id = $2`,
    [req.params.id, req.tenantId]
  );
  if (!result.rowCount) return res.status(404).json({ error: 'Post not found' });

  const post = result.rows[0];
  const publish = await instagramService.publishPost(post.client, post);
  const updated = await query(
    `UPDATE queued_posts SET status = 'published', provider_post_id = $1, updated_at = NOW()
     WHERE id = $2 RETURNING *`,
    [publish.providerPostId, post.id]
  );
  await audit(req, 'published', 'post', post.id, publish);
  res.json({ post: updated.rows[0], publish });
}));
