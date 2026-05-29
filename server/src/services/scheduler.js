import cron from 'node-cron';
import { query } from '../db/pool.js';
import { instagramService } from './instagramService.js';

export function startScheduler() {
  cron.schedule('* * * * *', async () => {
    const due = await query(
      `SELECT p.*, row_to_json(c.*) AS client
       FROM queued_posts p
       JOIN clients c ON c.id = p.client_id
       WHERE p.status = 'scheduled' AND p.scheduled_at <= NOW()
       ORDER BY p.scheduled_at ASC
       LIMIT 10`
    );

    for (const post of due.rows) {
      try {
        const result = await instagramService.publishPost(post.client, post);
        await query(
          `UPDATE queued_posts SET status = 'published', provider_post_id = $1, updated_at = NOW()
           WHERE id = $2`,
          [result.providerPostId, post.id]
        );
        await query(
          `INSERT INTO analytics_events (tenant_id, client_id, entity_type, entity_id, channel, event_type, payload)
           VALUES ($1, $2, 'post', $3, $4, 'published', $5)`,
          [post.tenant_id, post.client_id, post.id, post.channel, result]
        );
      } catch (error) {
        await query('UPDATE queued_posts SET status = $1, updated_at = NOW() WHERE id = $2', ['failed', post.id]);
      }
    }
  });
}
