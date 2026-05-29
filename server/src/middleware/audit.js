import { query } from '../db/pool.js';

export async function audit(req, action, entityType, entityId, payload = {}) {
  await query(
    `INSERT INTO audit_logs (tenant_id, user_id, action, entity_type, entity_id, payload, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [req.tenantId || null, req.user?.id || null, action, entityType, entityId || null, payload, req.ip]
  );
}
