import { env } from '../config/env.js';

export class InstagramService {
  async publishPost(client, post) {
    const accountId = client.instagram_account?.businessAccountId;
    const token = client.instagram_account?.accessToken;

    if (!accountId || !token) {
      return {
        mode: 'dry_run',
        providerPostId: `ig_dry_${post.id}`,
        message: 'Instagram credentials missing; post recorded as dry-run publish.'
      };
    }

    const media = await fetch(`${env.instagramGraphBaseUrl}/${accountId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: post.media_url,
        caption: post.caption,
        access_token: token
      })
    }).then((response) => response.json());

    if (media.error) throw new Error(media.error.message);

    const publish = await fetch(`${env.instagramGraphBaseUrl}/${accountId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: media.id, access_token: token })
    }).then((response) => response.json());

    if (publish.error) throw new Error(publish.error.message);
    return { mode: 'live', providerPostId: publish.id };
  }

  optimizeSchedule(analyticsRows = []) {
    const fallback = ['09:00', '12:30', '17:30'];
    if (!analyticsRows.length) return fallback;

    const byHour = new Map();
    for (const row of analyticsRows) {
      const hour = new Date(row.occurred_at).getHours();
      byHour.set(hour, (byHour.get(hour) || 0) + Number(row.value));
    }

    return [...byHour.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hour]) => `${String(hour).padStart(2, '0')}:00`);
  }
}

export const instagramService = new InstagramService();
