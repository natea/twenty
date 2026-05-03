import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handleChatwootWebhook } from '../../../webhooks/chatwoot-handler.js';

vi.mock('../../../queue/queue.js', () => ({
  enqueueJob: vi.fn().mockResolvedValue(undefined),
}));

import { enqueueJob } from '../../../queue/queue.js';
const mockEnqueue = enqueueJob as ReturnType<typeof vi.fn>;

const makeConvPayload = (event: string, overrides = {}) => ({
  event,
  data: {
    id: 101,
    status: 'open',
    inbox_name: 'Live Chat',
    created_at: 1700000000,
    updated_at: 1700000001,
    meta: {
      sender: { id: 42, name: 'Alice', email: 'alice@example.com' },
    },
    ...overrides,
  },
});

describe('handleChatwootWebhook — conversation events', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
  });

  it('enqueues conversation_created', async () => {
    await handleChatwootWebhook(makeConvPayload('conversation_created'));
    expect(mockEnqueue).toHaveBeenCalledOnce();
    const [event] = mockEnqueue.mock.calls[0] as [{ type: string; source: string }];
    expect(event.type).toBe('conversation_created');
    expect(event.source).toBe('chatwoot');
  });

  it('enqueues conversation_updated', async () => {
    await handleChatwootWebhook(makeConvPayload('conversation_updated'));
    expect(mockEnqueue).toHaveBeenCalledOnce();
  });

  it('enqueues conversation_resolved', async () => {
    await handleChatwootWebhook(
      makeConvPayload('conversation_resolved', { status: 'resolved' }),
    );
    expect(mockEnqueue).toHaveBeenCalledOnce();
  });

  it('derives a stable event id', async () => {
    const payload = makeConvPayload('conversation_created');
    await handleChatwootWebhook(payload);
    await handleChatwootWebhook(payload);
    // Same payload => same event ID => enqueue called twice with same ID
    const ids = mockEnqueue.mock.calls.map(
      (call) => (call as [{ id: string }])[0].id,
    );
    expect(ids[0]).toBe(ids[1]);
  });
});
