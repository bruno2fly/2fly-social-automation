import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import { env } from './config/env.js';
import { authRouter } from './routes/auth.js';
import { clientsRouter } from './routes/clients.js';
import { templatesRouter } from './routes/templates.js';
import { postsRouter } from './routes/posts.js';
import { approvalsRouter } from './routes/approvals.js';
import { prospectsRouter } from './routes/prospects.js';
import { outreachRouter } from './routes/outreach.js';
import { analyticsRouter } from './routes/analytics.js';
import { webhooksRouter } from './routes/webhooks.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({ origin: env.nodeEnv === 'production' ? true : env.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  app.use(rateLimit({ windowMs: env.rateLimitWindowMs, max: env.rateLimitMax }));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, service: '2fly-social-automation', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/clients', clientsRouter);
  app.use('/api/templates', templatesRouter);
  app.use('/api/posts', postsRouter);
  app.use('/api/approvals', approvalsRouter);
  app.use('/api/prospects', prospectsRouter);
  app.use('/api/outreach', outreachRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/webhooks', webhooksRouter);

  const clientDist = path.resolve(__dirname, '../../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDist, 'index.html'), (error) => {
      if (error) next();
    });
  });

  app.use((error, req, res, next) => {
    if (error?.name === 'ZodError') return res.status(400).json({ error: 'Validation failed', details: error.errors });
    console.error(error);
    res.status(500).json({ error: error.message || 'Internal server error' });
  });

  return app;
}
