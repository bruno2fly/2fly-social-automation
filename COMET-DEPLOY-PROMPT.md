# Comet Deployment Prompt - 2FLY Social Automation CRM

## Context
Production-ready multi-tenant SaaS CRM for social media automation and LinkedIn lead generation. Ready for $1K/month enterprise customers.

## Task: Complete Production Deployment

### 1. Create Supabase Database
- Go to https://supabase.com/dashboard/new/new-project
- Project name: `2fly-social-crm-prod`
- Region: US East
- Save database password
- Copy IPv4 connection string from Settings → Database

### 2. Deploy Database Schema
- In Supabase Dashboard → SQL Editor
- Execute the schema from `server/db/001_initial_schema.sql`
- Verify all tables created successfully

### 3. Push to GitHub
- Create new repository: `2fly-social-automation`
- Push current code (already committed)
- Make repository public or accessible to Vercel

### 4. Deploy to Vercel
- Import project from GitHub
- Root directory: `.` (project root)
- Framework: Other
- Build command: `cd client && npm install && npm run build`
- Output directory: `client/dist`

### 5. Configure Environment Variables in Vercel
```
NODE_ENV=production
DATABASE_URL=<supabase-ipv4-connection-string>
JWT_SECRET=2fly-social-automation-super-secure-jwt-secret-2024-production
JWT_EXPIRES_IN=8h
CLIENT_ORIGIN=<vercel-deployment-url>
INSTAGRAM_GRAPH_BASE_URL=https://graph.facebook.com/v21.0
LINKEDIN_API_BASE_URL=https://api.linkedin.com/v2
WEBHOOK_SIGNING_SECRET=2fly-webhook-secret-2024-production
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
```

### 6. Initialize Admin User
After deployment, make this API call:
```bash
curl -X POST https://your-app.vercel.app/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{
    "tenantName": "2FLY Digital Marketing",
    "adminEmail": "admin@2flydigitalmarketing.com",
    "adminPassword": "2FLY2024SecureAdmin!",
    "adminName": "Bruno Lima"
  }'
```

### 7. Test Complete Workflow
1. Login with admin credentials
2. Create test client
3. Create content template
4. Schedule test post
5. Verify approval workflow works

## Expected Outcome
- ✅ Production CRM running on Vercel
- ✅ PostgreSQL database on Supabase
- ✅ Admin account created and working
- ✅ Ready for $1K/month customers
- ✅ Multi-tenant architecture active
- ✅ Authentication and authorization working

## Architecture Features
- **Multi-tenant SaaS**: Separate data by tenant_id
- **Instagram Business API**: Content scheduling and analytics
- **LinkedIn Automation**: Compliant lead generation
- **Approval Workflows**: Content review before posting
- **Audit Logging**: Full compliance tracking
- **Role-Based Access**: Owner/Admin/Manager/Viewer roles
- **Analytics Dashboard**: Performance tracking
- **Webhook System**: Integration-ready

## Pricing Ready
This system supports enterprise customers at $1,000/month with:
- Multi-client management
- Advanced analytics and reporting
- Custom API integrations
- Priority support tiers
- Compliance-ready audit trails

## Files Modified/Created
- `vercel.json` - Deployment configuration
- `deploy.md` - Complete deployment guide
- All source code committed and ready
- Database schema production-ready

Complete this deployment and the CRM will be live and ready for enterprise customers.