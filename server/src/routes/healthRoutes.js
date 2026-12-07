import { Router } from 'express';
import { env } from '../config/env.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    service: 'sr-clothing-server',
    status: 'ok',
    environment: env.nodeEnv,
    supabaseConfigured: Boolean(env.supabaseUrl && env.supabasePublicKey),
    serviceRoleConfigured: Boolean(env.supabaseServiceRoleKey),
    integrations: env.integrations,
    timestamp: new Date().toISOString(),
  });
});

export default router;
