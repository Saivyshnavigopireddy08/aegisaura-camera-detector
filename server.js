import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { AegisSentinelEngine } from './src/engine/sentinelEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const engine = new AegisSentinelEngine(200);

app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:"
  );
  next();
});

const rateBucket = new Map();
app.use('/api/', (req, res, next) => {
  const ip = req.ip || 'local';
  const now = Date.now();
  const record = rateBucket.get(ip) || { count: 0, resetAt: now + 60000 };

  if (now > record.resetAt) {
    record.count = 0;
    record.resetAt = now + 60000;
  }

  record.count += 1;
  if (rateBucket.size > 5000) {
    rateBucket.clear();
  }
  rateBucket.set(ip, record);

  if (record.count > 120) {
    return res.status(429).json({ ok: false, error: 'Too many requests. Please slow down.' });
  }
  next();
});

app.use(express.static(__dirname));

app.post('/api/analyze', (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({ ok: false, error: 'Invalid sensor payload.' });
    }
    const result = engine.analyzeEnvironment(req.body);
    return res.status(200).json({ ok: true, ...result });
  } catch {
    return res.status(500).json({ ok: false, error: 'Internal engine analysis error.' });
  }
});

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    status: 'healthy',
    service: 'AegisAura Privacy Sentinel',
    metrics: engine.getEfficiencyMetrics()
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const PORT = process.env.PORT || 8080;
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`AegisAura Sentinel running on port ${PORT}`);
  });
}

export { app, engine };
