import { Hono } from 'hono';
import { serve } from '@hono/node-server';
import { loadConfig } from '../../shared/config/env.js';
import { verifyChatwootSignature } from './webhooks/chatwoot-verify.js';
import { handleChatwootWebhook } from './webhooks/chatwoot-handler.js';
import { verifyGhostSignature } from './webhooks/ghost-verify.js';
import { handleGhostWebhook } from './webhooks/ghost-handler.js';
import { ChatwootClient } from '../../shared/clients/chatwoot.js';
import { GhostClient } from '../../shared/clients/ghost.js';
import { startWorker } from './queue/worker.js';

const app = new Hono();

// Log every incoming request so "nothing in the log" is unambiguous.
app.use('*', async (c, next) => {
  const start = Date.now();
  await next();
  console.log(`[req] ${c.req.method} ${c.req.path} → ${c.res.status} (${Date.now() - start}ms)`);
});

// ── Health check ─────────────────────────────────────────────────────────────

app.get('/healthz', (c) => c.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Chatwoot webhooks ─────────────────────────────────────────────────────────

app.post('/webhooks/chatwoot', async (c) => {
  const secret = process.env['CHATWOOT_WEBHOOK_SECRET'] ?? '';
  const rawBody = await c.req.text();
  const signature = c.req.header('x-chatwoot-signature') ?? '';
  const timestamp = c.req.header('x-chatwoot-timestamp') ?? '';

  const valid = verifyChatwootSignature(rawBody, signature, timestamp, secret);
  if (!valid) {
    console.warn('[chatwoot] Rejected delivery: invalid signature', {
      hasSignature: !!signature,
      hasTimestamp: !!timestamp,
      hasSecret: !!secret,
    });
    return c.json({ error: 'Invalid signature' }, 401);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400);
  }

  await handleChatwootWebhook(body);
  return c.json({ ok: true });
});

// ── Ghost webhooks ────────────────────────────────────────────────────────────

app.post('/webhooks/ghost', async (c) => {
  const secret = process.env['GHOST_WEBHOOK_SECRET'] ?? '';
  const rawBody = await c.req.text();
  const signature = c.req.header('x-ghost-signature') ?? '';

  const valid = verifyGhostSignature(rawBody, signature, secret);
  if (!valid) {
    console.warn('[ghost] Rejected delivery: invalid signature', {
      hasSignature: !!signature,
      hasSecret: !!secret,
    });
    return c.json({ error: 'Invalid signature' }, 401);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return c.json({ error: 'Invalid JSON' }, 400);
  }

  await handleGhostWebhook(body);
  return c.json({ ok: true });
});

// ── Admin: register webhooks ──────────────────────────────────────────────────

app.post('/admin/register-chatwoot-webhooks', async (c) => {
  const client = ChatwootClient.fromEnv();
  const webhookUrl =
    process.env['CHATWOOT_WEBHOOK_URL'] ??
    `http://localhost:${process.env['APP_PORT'] ?? 3100}/webhooks/chatwoot`;

  const result = await client.registerWebhook(webhookUrl, [
    'contact_created',
    'contact_updated',
    'conversation_created',
    'conversation_updated',
    // Resolution arrives via conversation_status_changed (status="resolved").
    'conversation_status_changed',
  ]);

  return c.json({ registered: result });
});

app.post('/admin/register-ghost-webhooks', async (c) => {
  const client = GhostClient.fromEnv();
  const secret = process.env['GHOST_WEBHOOK_SECRET'] ?? '';
  const webhookUrl =
    process.env['GHOST_WEBHOOK_URL'] ??
    `http://localhost:${process.env['APP_PORT'] ?? 3100}/webhooks/ghost`;

  const events = ['member.added', 'member.edited', 'member.deleted'];
  const results: unknown[] = [];
  for (const event of events) {
    const r = await client.registerWebhook(event, webhookUrl, secret);
    results.push(r);
  }

  return c.json({ registered: results });
});

// ── Start server ──────────────────────────────────────────────────────────────

const cfg = loadConfig();
serve({ fetch: app.fetch, port: cfg.APP_PORT }, () => {
  console.log(`[receiver] Listening on port ${cfg.APP_PORT}`);
});

const worker = startWorker();
worker.on('ready', () => console.log('[worker] ready'));
worker.on('completed', (job) => console.log(`[worker] completed ${job.id} (${job.name})`));
worker.on('failed', (job, err) => console.error(`[worker] failed ${job?.id}: ${err.message}`));

export { app };
