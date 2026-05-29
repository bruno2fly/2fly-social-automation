# 2FLY Dual Social Automation

Production-oriented automation platform for 2FLY Digital Marketing:

- Instagram Business API content scheduling, approval, analytics, templates, and multi-client management.
- LinkedIn B2B lead generation using compliant API-style handoffs, no scraping, prospect scoring, messaging sequences, and sales handoff.
- Node/Express API, PostgreSQL schema, React dashboard, JWT multi-tenant auth, audit logs, webhooks, Docker, and Railway config.

## Quick Start

```bash
npm install
cp .env.example .env
docker compose up -d postgres
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:8080` in production mode or `http://localhost:5173` when running the Vite dev server.

Seed login:

- Email: `admin@2fly.com`
- Password: `Password123!`

## Railway

1. Create a Railway PostgreSQL service.
2. Set the environment variables from `.env.example`, especially `DATABASE_URL`, `JWT_SECRET`, and API credentials.
3. Deploy from this repository. Railway uses `Dockerfile` and checks `/api/health`.
4. Run `npm run db:migrate` and `npm run db:seed` once from a Railway shell or local machine pointed at the Railway database.

## Compliance Notes

LinkedIn outreach is implemented through a compliance-safe provider interface. It stores opted-in/imported prospects and prepares sequence steps for approved API/partner or manual execution. It does not scrape LinkedIn or automate browser activity.
