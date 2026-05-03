import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handleGhostWebhook } from '../../../webhooks/ghost-handler.js';

vi.mock('../../../queue/queue.js', () => ({
  enqueueJob: vi.fn().mockResolvedValue(undefined),
}));

import { enqueueJob } from '../../../queue/queue.js';
const mockEnqueue = enqueueJob as ReturnType<typeof vi.fn>;

const makeMemberPayload = (event: string, overrides = {}) => ({
  event,
  member: {
    current: {
      id: 'ghost-member-1',
      email: 'alice@example.com',
      name: 'Alice Smith',
      subscribed: true,
      status: 'free',
      labels: [],
      ...overrides,
    },
  },
});

describe('handleGhostWebhook — member events', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
  });

  it('enqueues member.added', async () => {
    await handleGhostWebhook(makeMemberPayload('member.added'));
    expect(mockEnqueue).toHaveBeenCalledOnce();
    const [event] = mockEnqueue.mock.calls[0] as [{ type: string; source: string; externalId: string }];
    expect(event.type).toBe('member.added');
    expect(event.source).toBe('ghost');
    expect(event.externalId).toBe('ghost-member-1');
  });

  it('enqueues member.edited', async () => {
    await handleGhostWebhook(makeMemberPayload('member.edited'));
    expect(mockEnqueue).toHaveBeenCalledOnce();
  });

  it('enqueues member.deleted', async () => {
    await handleGhostWebhook(makeMemberPayload('member.deleted'));
    expect(mockEnqueue).toHaveBeenCalledOnce();
    const [event] = mockEnqueue.mock.calls[0] as [{ type: string }];
    expect(event.type).toBe('member.deleted');
  });

  it('ignores unknown event types', async () => {
    await handleGhostWebhook({ event: 'post.published', data: {} });
    expect(mockEnqueue).not.toHaveBeenCalled();
  });

  it('handles malformed payload gracefully', async () => {
    await expect(handleGhostWebhook(null)).resolves.not.toThrow();
    expect(mockEnqueue).not.toHaveBeenCalled();
  });
});
