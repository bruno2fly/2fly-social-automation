import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { audit } from '../middleware/audit.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { renderTemplate } from '../utils/renderTemplate.js';
import { linkedinService } from '../services/linkedinService.js';
import { handoffToSales } from '../services/salesHandoffService.js';

export const outreachRouter = Router();
outreachRouter.use(requireAuth);

outreachRouter.get('/sequences', asyncHandler(async (req, res) => {
  const sequences = await query('SELECT * FROM outreach_sequences WHERE tenant_id = $1 ORDER BY created_at DESC', [req.tenantId]);
  const steps = await query('SELECT * FROM outreach_steps WHERE tenant_id = $1 ORDER BY sequence_id, step_number', [req.tenantId]);
  res.json({ sequences: sequences.rows, steps: steps.rows });
}));

outreachRouter.post('/start', asyncHandler(async (req, res) => {
  const body = z.object({
    prospect_id: z.string().uuid(),
    sequence_id: z.string().uuid()
  }).parse(req.body);

  const prospectResult = await query('SELECT * FROM prospects WHERE id = $1 AND tenant_id = $2', [body.prospect_id, req.tenantId]);
  const steps = await query('SELECT * FROM outreach_steps WHERE sequence_id = $1 AND tenant_id = $2 ORDER BY step_number', [body.sequence_id, req.tenantId]);
  if (!prospectResult.rowCount || !steps.rowCount) return res.status(404).json({ error: 'Prospect or sequence not found' });

  const prospect = prospectResult.rows[0];
  const first = steps.rows[0];
  const [firstName] = prospect.full_name.split(' ');
  const message = renderTemplate(first.template, { ...prospect, firstName });

  const conversation = await query(
    `INSERT INTO conversations (tenant_id, prospect_id, sequence_id, current_step, status, next_action_at, owner_id)
     VALUES ($1,$2,$3,1,'active', NOW(), $4) RETURNING *`,
    [req.tenantId, body.prospect_id, body.sequence_id, req.user.id]
  );
  const queued = await linkedinService.queueCompliantMessage({ prospect, message });
  await query(
    `INSERT INTO conversation_messages (tenant_id, conversation_id, direction, body, status, provider_message_id, scheduled_at)
     VALUES ($1,$2,'outbound',$3,'draft',$4,NOW())`,
    [req.tenantId, conversation.rows[0].id, message, queued.providerMessageId]
  );
  await query('UPDATE prospects SET status = $1 WHERE id = $2', ['queued', prospect.id]);
  await audit(req, 'started', 'conversation', conversation.rows[0].id, { prospect_id: prospect.id });
  res.status(201).json({ conversation: conversation.rows[0], queued });
}));

outreachRouter.get('/conversations', asyncHandler(async (req, res) => {
  const result = await query(
    `SELECT cv.*, row_to_json(p.*) AS prospect,
      COALESCE(json_agg(m.* ORDER BY m.created_at) FILTER (WHERE m.id IS NOT NULL), '[]') AS messages
     FROM conversations cv
     JOIN prospects p ON p.id = cv.prospect_id
     LEFT JOIN conversation_messages m ON m.conversation_id = cv.id
     WHERE cv.tenant_id = $1
     GROUP BY cv.id, p.id
     ORDER BY cv.created_at DESC`,
    [req.tenantId]
  );
  res.json({ conversations: result.rows });
}));

outreachRouter.post('/conversations/:id/handoff', asyncHandler(async (req, res) => {
  const conversation = await query(
    `SELECT cv.*, row_to_json(p.*) AS prospect
     FROM conversations cv JOIN prospects p ON p.id = cv.prospect_id
     WHERE cv.id = $1 AND cv.tenant_id = $2`,
    [req.params.id, req.tenantId]
  );
  if (!conversation.rowCount) return res.status(404).json({ error: 'Conversation not found' });

  const result = await handoffToSales({ tenantId: req.tenantId, conversation: conversation.rows[0] });
  await query('UPDATE conversations SET status = $1 WHERE id = $2', ['handoff', req.params.id]);
  await query('UPDATE prospects SET status = $1 WHERE id = $2', ['handoff', conversation.rows[0].prospect.id]);
  await audit(req, 'handoff', 'conversation', req.params.id, result);
  res.json({ handoff: result });
}));
