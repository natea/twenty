import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';

// Mock queue and env before importing server
vi.mock('../../queue/queue.js', () => ({
  enqueueJob: vi.fn().mockResolvedValue(undefined),
  closeQueue: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../../../../shared/config/env.js', () => ({
  loadConfig: vi.fn(() => ({ APP_PORT: 3100 })),
  config: { APP_PORT: 3100 },
}));

// Mock @hono/node-server to prevent actual HTTP listener
vi.mock('@hono/node-server', () => ({
  serve: vi.fn(),
}));

import { app } from '../../server.js';

const CHATWOOT_SECRET = 'test-chatwoot-secret';
const GHOST_SECRET = 'test-ghost-secret';

function chatwootSig(body: string): string {
  return crypto.createHmac('sha256', CHATWOOT_SECRET).update(body).digest('hex');
}

function ghostSig(body: string): string {
  const ts = '1700000000';
  const hash = crypto
    .createHmac('sha256', GHOST_SECRET)
    .update(`${body}${ts}`)
    .digest('hex');
  return `sha256=${hash}, t=${ts}`;
}

describe('Receiver E2E (Hono + mocked queue)', () => {
  beforeEach(() => {
    process.env['CHATWOOT_WEBHOOK_SECRET'] = CHATWOOT_SECRET;
    process.env['GHOST_WEBHOOK_SECRET'] = GHOST_SECRET;
  });

  it('GET /healthz returns 200', async () => {
    const res = await app.request('/healthz');
    expect(res.status).toBe(200);
    const body = await res.json() as { status: string };
    expect(body.status).toBe('ok');
  });

  it('POST /webhooks/chatwoot returns 401 with bad signature', async () => {
    const body = JSON.stringify({ event: 'contact_created', data: {} });
    const res = await app.request('/webhooks/chatwoot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-chatwoot-signature': 'badsig',
      },
      body,
    });
    expect(res.status).toBe(401);
  });

  it('POST /webhooks/chatwoot returns 200 with valid signature', async () => {
    const payload = JSON.stringify({
      event: 'contact_created',
      data: { id: 1, email: 'a@test.com', name: 'Test', phone_number: null },
    });
    const res = await app.request('/webhooks/chatwoot', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-chatwoot-signature': chatwootSig(payload),
      },
      body: payload,
    });
    expect(res.status).toBe(200);
  });

  it('POST /webhooks/ghost returns 401 with bad signature', async () => {
    const body = JSON.stringify({ event: 'member.added', member: {} });
    const res = await app.request('/webhooks/ghost', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ghost-signature': 'bad',
      },
      body,
    });
    expect(res.status).toBe(401);
  });

  it('POST /webhooks/ghost returns 200 with valid signature', async () => {
    const payload = JSON.stringify({
      event: 'member.added',
      member: {
        current: {
          id: 'g1',
          email: 'a@test.com',
          name: 'Test',
          subscribed: true,
          status: 'free',
          labels: [],
        },
      },
    });
    const res = await app.request('/webhooks/ghost', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-ghost-signature': ghostSig(payload),
      },
      body: payload,
    });
    expect(res.status).toBe(200);
  });
});
