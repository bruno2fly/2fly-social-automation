import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './pool.js';

async function main() {
  await withTransaction(async (client) => {
    const tenant = await client.query(
      `INSERT INTO tenants (name) VALUES ('2FLY Digital Marketing')
       ON CONFLICT DO NOTHING
       RETURNING id`
    );

    const tenantId = tenant.rows[0]?.id || (await client.query('SELECT id FROM tenants LIMIT 1')).rows[0].id;
    const passwordHash = await bcrypt.hash('Password123!', 12);

    await client.query(
      `INSERT INTO users (tenant_id, email, password_hash, full_name, role)
       VALUES ($1, 'admin@2fly.com', $2, '2FLY Admin', 'owner')
       ON CONFLICT (email) DO NOTHING`,
      [tenantId, passwordHash]
    );

    const clients = [
      ['Summit Roofing', 'contractors', 'confident', ['#0f766e', '#f97316']],
      ['Harbor Table', 'restaurants', 'warm', ['#b91c1c', '#facc15']],
      ['Northstar Health', 'healthcare', 'trusted', ['#2563eb', '#14b8a6']]
    ];

    for (const [name, industry, voice, colors] of clients) {
      await client.query(
        `INSERT INTO clients (tenant_id, name, industry, brand_voice, brand_colors, instagram_account, linkedin_profile)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          tenantId,
          name,
          industry,
          voice,
          JSON.stringify(colors),
          JSON.stringify({ username: name.toLowerCase().replaceAll(' ', '_'), businessAccountId: '' }),
          JSON.stringify({ organizationUrn: '', profileUrl: '' })
        ]
      );
    }

    const templates = [
      ['Before / After Project', 'contractors', 'instagram', 'carousel', 'Before and after from {{project}}. Built by a crew that keeps timelines tight and details clean. #{{city}}Contractors', 'Jobsite before and after carousel with brand colors'],
      ['Chef Feature', 'restaurants', 'instagram', 'image', 'Tonight from the kitchen: {{dish}}. Fresh prep, local flavor, and tables ready at {{time}}.', 'Close-up restaurant dish photography'],
      ['Care Tip', 'healthcare', 'instagram', 'image', '{{tip}} Small habits compound into better health. Book your visit with {{practice}}.', 'Clean healthcare educational graphic'],
      ['Enterprise Pain Point', 'contractors', 'linkedin', 'connection', 'Hi {{firstName}}, noticed your work leading {{company}}. We help contractor teams turn project proof into predictable B2B demand. Open to connecting?', null]
    ];

    for (const template of templates) {
      await client.query(
        `INSERT INTO content_templates (tenant_id, name, industry, channel, format, caption_template, variables)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [tenantId, ...template, JSON.stringify(['project', 'city', 'dish', 'time', 'tip', 'practice', 'firstName', 'company'])]
      );
    }

    const sequence = await client.query(
      `INSERT INTO outreach_sequences (tenant_id, name, industry, role_category)
       VALUES ($1, 'Contractor Owner 5 Touch', 'contractors', 'owner')
       RETURNING id`,
      [tenantId]
    );

    const steps = [
      [1, 0, 'Hi {{firstName}}, I saw {{company}} is growing in {{industry}}. We help teams convert project wins into booked B2B conversations. Open to connecting?'],
      [2, 2, 'Thanks for connecting, {{firstName}}. Curious if {{company}} is using case studies or jobsite content to win larger contracts this quarter.'],
      [3, 5, 'One idea: package recent project proof into short LinkedIn posts for owners and enterprise buyers. Worth a quick benchmark?'],
      [4, 9, 'I can send a 3-point content audit for {{company}} if useful. No pitch needed.'],
      [5, 14, 'Closing the loop. If B2B demand gen becomes a priority, I can share what is working for contractor teams right now.']
    ];

    for (const [step, delay, template] of steps) {
      await client.query(
        `INSERT INTO outreach_steps (tenant_id, sequence_id, step_number, delay_days, template)
         VALUES ($1, $2, $3, $4, $5)`,
        [tenantId, sequence.rows[0].id, step, delay, template]
      );
    }
  });

  await pool.end();
  console.log('Seed data ready. Login with admin@2fly.com / Password123!');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
