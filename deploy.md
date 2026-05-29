# 2FLY Social Automation CRM - Production Deployment Guide

## Step 1: Create Supabase Project

1. Go to [https://supabase.com/dashboard/new/new-project](https://supabase.com/dashboard/new/new-project)
2. Create a new project:
   - **Name**: `2fly-social-crm-prod`
   - **Organization**: 2FLY Digital Marketing (or personal)
   - **Database Password**: Use a strong password (save it)
   - **Region**: US East (us-east-1)
3. Wait for the project to be created (~2 minutes)

## Step 2: Get Database Connection Info

After the project is created:
1. Go to **Project Settings** → **Database**
2. Find **Connection string** → **IPv4**
3. Copy the connection string that looks like:
   ```
   postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
   ```

## Step 3: Deploy Database Schema

1. In Supabase Dashboard → **SQL Editor**
2. Create a new query and paste the contents of `server/db/001_initial_schema.sql`
3. Click **Run** to execute the schema

## Step 4: Deploy to Vercel

1. Push this repository to GitHub (if not already done)
2. Connect to Vercel and import this project
3. Configure these environment variables:

### Required Environment Variables:
```
NODE_ENV=production
DATABASE_URL=postgresql://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
JWT_SECRET=your-super-secure-jwt-secret-at-least-32-chars
JWT_EXPIRES_IN=8h
CLIENT_ORIGIN=https://your-app.vercel.app
INSTAGRAM_GRAPH_BASE_URL=https://graph.facebook.com/v21.0
LINKEDIN_API_BASE_URL=https://api.linkedin.com/v2
WEBHOOK_SIGNING_SECRET=your-webhook-secret
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
```

### Optional (add when ready):
```
INSTAGRAM_APP_ID=your-instagram-app-id
INSTAGRAM_APP_SECRET=your-instagram-app-secret
LINKEDIN_CLIENT_ID=your-linkedin-client-id
LINKEDIN_CLIENT_SECRET=your-linkedin-client-secret
SALES_WEBHOOK_URL=https://your-webhook-endpoint.com
```

## Step 5: Initialize Database Data

After deployment, make a POST request to `/api/auth/setup` to create the initial tenant and admin user:

```bash
curl -X POST https://your-app.vercel.app/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{
    "tenantName": "2FLY Digital Marketing",
    "adminEmail": "admin@2flydigitalmarketing.com",
    "adminPassword": "YourSecurePassword123!",
    "adminName": "Bruno Lima"
  }'
```

## Step 6: Test Complete Workflow

1. Visit your deployed application
2. Log in with the admin credentials
3. Create a test client
4. Create content templates
5. Schedule a test post
6. Verify approval workflow

## Production Ready Features

✅ **Multi-tenant SaaS architecture**
✅ **JWT authentication with role-based access**  
✅ **PostgreSQL with proper indexes and constraints**
✅ **Audit logging for compliance**
✅ **Instagram Business API integration**
✅ **LinkedIn lead generation system**
✅ **Content approval workflow**
✅ **Analytics and reporting**
✅ **Webhook system for integrations**
✅ **Rate limiting and security**

## Pricing Tier: $1K/month

This CRM is ready for customers paying $1,000/month with enterprise features:
- Multi-client management
- Advanced analytics
- Custom integrations
- Priority support
- Advanced security features
- Compliance-ready audit logs

## Support & Maintenance

- **Database backups**: Automatic daily backups via Supabase
- **Monitoring**: Built-in health checks and error handling
- **Scaling**: Serverless architecture scales automatically
- **Updates**: CI/CD via Vercel with zero downtime