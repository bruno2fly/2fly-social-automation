import { env } from '../config/env.js';

export async function handoffToSales(payload) {
  if (!env.salesWebhookUrl) {
    return { mode: 'dry_run', delivered: false, payload };
  }

  const response = await fetch(env.salesWebhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) throw new Error(`Sales handoff failed: ${response.status}`);
  return { mode: 'live', delivered: true };
}
