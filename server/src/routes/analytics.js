import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const analyticsRouter = Router();
analyticsRouter.use(requireAuth);

analyticsRouter.get('/dashboard', asyncHandler(async (req, res) => {
  const [summary, channel, pipeline] = await Promise.all([
    query(
      `SELECT
        (SELECT COUNT(*)::int FROM clients WHERE tenant_id = $1 AND status = 'active') AS active_clients,
        (SELECT COUNT(*)::int FROM queued_posts WHERE tenant_id = $1 AND status IN ('scheduled','pending_approval')) AS queued_posts,
        (SELECT COUNT(*)::int FROM prospects WHERE tenant_id = $1 AND status IN ('new','queued','contacted')) AS active_prospects,
        (SELECT COUNT(*)::int FROM approvals WHERE tenant_id = $1 AND status = 'pending') AS pending_approvals`,
      [req.tenantId]
    ),
    query(
      `SELECT channel, event_type, SUM(value)::float AS value
       FROM analytics_events
       WHERE tenant_id = $1 AND occurred_at > NOW() - INTERVAL '30 days'
       GROUP BY channel, event_type
       ORDER BY channel, event_type`,
      [req.tenantId]
    ),
    query(
      `SELECT status, COUNT(*)::int AS count
       FROM prospects
       WHERE tenant_id = $1
       GROUP BY status
       ORDER BY status`,
      [req.tenantId]
    )
  ]);

  res.json({ summary: summary.rows[0], channelMetrics: channel.rows, prospectPipeline: pipeline.rows });
}));

analyticsRouter.post('/events', asyncHandler(async (req, res) => {
  const {
    client_id,
    entity_type,
    entity_id,
    channel,
    event_type,
    value = 1,
    payload = {},
    occurred_at = new Date().toISOString()
  } = req.body;

  const result = await query(
    `INSERT INTO analytics_events (tenant_id, client_id, entity_type, entity_id, channel, event_type, value, payload, occurred_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [req.tenantId, client_id || null, entity_type, entity_id || null, channel, event_type, value, payload, occurred_at]
  );
  res.status(201).json({ event: result.rows[0] });
}));
