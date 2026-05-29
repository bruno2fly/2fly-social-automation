import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 8080),
  host: process.env.HOST || '0.0.0.0',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 60000),
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 120),
  instagramGraphBaseUrl: process.env.INSTAGRAM_GRAPH_BASE_URL || 'https://graph.facebook.com/v21.0',
  linkedinApiBaseUrl: process.env.LINKEDIN_API_BASE_URL || 'https://api.linkedin.com/v2',
  salesWebhookUrl: process.env.SALES_WEBHOOK_URL || '',
  webhookSigningSecret: process.env.WEBHOOK_SIGNING_SECRET || 'dev-webhook-secret'
};

if (!env.databaseUrl && env.nodeEnv !== 'test') {
  console.warn('DATABASE_URL is not set. Database-backed endpoints will fail until configured.');
}
