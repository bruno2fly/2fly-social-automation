import { env } from './config/env.js';
import { createApp } from './app.js';
import { startScheduler } from './services/scheduler.js';

const app = createApp();

app.listen(env.port, env.host, () => {
  console.log(`2FLY automation API listening on ${env.host}:${env.port}`);
  if (env.nodeEnv !== 'test') startScheduler();
});
