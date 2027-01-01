import express from 'express';
import { supabase } from '../config/supabase.js';

const router = express.Router();

const getBaseHealth = () => {
  const mem = process.memoryUsage();
  return {
    status: 'ok',
    service: 'samikaran-backend',
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development',
    memoryMB: {
      rss: Math.round((mem.rss / 1024 / 1024) * 100) / 100,
      heapUsed: Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100,
    },
  };
};

const checkDatabase = async (timeoutMs = 4000) => {
  const startedAt = Date.now();
  let timer;
  try {
    const queryPromise = supabase.from('settings').select('id').limit(1);
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Database check timed out')), timeoutMs);
    });
    const { error } = await Promise.race([queryPromise, timeoutPromise]);
    clearTimeout(timer);
    if (error) {
      return { status: 'error', latencyMs: Date.now() - startedAt, message: 'Database query failed' };
    }
    return { status: 'connected', latencyMs: Date.now() - startedAt };
  } catch (err) {
    clearTimeout(timer);
    return {
      status: 'error',
      latencyMs: Date.now() - startedAt,
      message: err?.message === 'Database check timed out' ? 'Database check timed out' : 'Database unreachable',
    };
  }
};

// Fast liveness check (also supports ?check=db for combined check)
router.get('/', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const payload = getBaseHealth();

  if (req.query.check === 'db' || req.query.db === '1') {
    const database = await checkDatabase();
    const isHealthy = database.status === 'connected';
    return res.status(isHealthy ? 200 : 503).json({
      ...payload,
      status: isHealthy ? 'ok' : 'degraded',
      message: isHealthy ? 'Server and database are healthy' : 'Database check failed',
      database,
    });
  }

  return res.status(200).json(payload);
});

// Readiness check including live Supabase connectivity & latency
router.get('/db', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const payload = getBaseHealth();
  const database = await checkDatabase();
  const isHealthy = database.status === 'connected';
  return res.status(isHealthy ? 200 : 503).json({
    ...payload,
    status: isHealthy ? 'ok' : 'degraded',
    message: isHealthy ? 'Server and database are healthy' : 'Database check failed',
    database,
  });
});

export default router;
