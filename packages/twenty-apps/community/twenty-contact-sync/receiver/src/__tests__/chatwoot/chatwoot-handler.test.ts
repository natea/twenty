import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handleChatwootWebhook } from '../../../webhooks/chatwoot-handler.js';

// Mock the queue so we don't need Redis
vi.mock('../../../queue/queue.js', () => ({
  enqueueJob: vi.fn().mockResolvedValue(undefined),
}));

import { enqueueJob } from '../../../queue/queue.js';

const mockEnqueue = enqueueJob as ReturnType<typeof vi.fn>;

describe('handleChatwootWebhook — contact events', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
  });

  it('enqueues a contact_created event with email', async () => {
    const body = {
      event: 'contact_created',
      data: {
        id: 42,
        email: 'alice@example.com',
        name: 'Alice Smith',
        phone_number: null,
        additional_attributes: {},
      },
    };
    await handleChatwootWebhook(body);
    expect(mockEnqueue).toHaveBeenCalledOnce();
    const [event] = mockEnqueue.mock.calls[0] as [{ source: string; type: string; externalId: string }];
    expect(event.source).toBe('chatwoot');
    expect(event.type).toBe('contact_created');
    expect(event.externalId).toBe('42');
  });

  it('enqueues even when contact has no email so worker can record a SyncIssue', async () => {
    const body = {
      event: 'contact_created',
      data: { id: 99, email: null, name: 'No Email', phone_number: null },
    };
    await handleChatwootWebhook(body);
    expect(mockEnqueue).toHaveBeenCalledOnce();
  });

  it('handles contact_updated event', async () => {
    const body = {
      event: 'contact_updated',
      data: {
        id: 42,
        email: 'alice@example.com',
        name: 'Alice Updated',
        phone_number: null,
      },
    };
    await handleChatwootWebhook(body);
    expect(mockEnqueue).toHaveBeenCalledOnce();
    const [event] = mockEnqueue.mock.calls[0] as [{ type: string }];
    expect(event.type).toBe('contact_updated');
  });

  it('ignores unknown event types gracefully', async () => {
    const body = { event: 'some_other_event', data: {} };
    await expect(handleChatwootWebhook(body)).resolves.not.toThrow();
    expect(mockEnqueue).not.toHaveBeenCalled();
  });

  it('ignores malformed payload gracefully', async () => {
    await expect(handleChatwootWebhook('not an object')).resolves.not.toThrow();
  });
});
