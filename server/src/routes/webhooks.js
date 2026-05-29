import crypto from 'node:crypto';
import { Router } from 'express';
import { query } from '../db/pool.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const webhooksRouter = Router();

function isValidSignature(req) {
  const signature = req.headers['x-2fly-signature'];
  if (!signature) return true;
  const digest = crypto.createHmac('sha256', env.webhookSigningSecret).update(JSON.stringify(req.body)).digest('hex');
  if (signature.length !== digest.length) return false;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(digest));
}

webhooksRouter.post('/instagram', asyncHandler(async (req, res) => {
  if (!isValidSignature(req)) return res.status(401).json({ error: 'Invalid signature' });
  const event = req.body;
  await query(
    `INSERT INTO analytics_events (tenant_id, client_id, entity_type, entity_id, channel, event_type, value, payload)
     SELECT tenant_id, id, 'post', NULL, 'instagram', $1, $2, $3
     FROM clients
     WHERE instagram_account->>'businessAccountId' = $4
     LIMIT 1`,
    [event.type || 'webhook', Number(event.value || 1), event, event.businessAccountId || '']
  );
  res.json({ received: true });
}));

webhooksRouter.post('/linkedin', asyncHandler(async (req, res) => {
  if (!isValidSignature(req)) return res.status(401).json({ error: 'Invalid signature' });
  const event = req.body;
  if (event.prospectId && event.tenantId) {
    await query(
      `UPDATE prospects SET status = $1 WHERE id = $2 AND tenant_id = $3`,
      [event.type === 'reply' ? 'replied' : 'contacted', event.prospectId, event.tenantId]
    );
  }
  res.json({ received: true });
}));
