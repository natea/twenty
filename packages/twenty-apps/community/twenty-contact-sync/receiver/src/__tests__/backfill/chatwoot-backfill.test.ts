import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock dependencies before importing the module under test
vi.mock('../../../../shared/clients/chatwoot.js', () => ({
  ChatwootClient: {
    fromEnv: vi.fn(() => ({
      listContacts: vi.fn(async function* () {
        yield { id: 1, email: 'a@example.com', name: 'Alice', phone_number: null, additional_attributes: {} };
        yield { id: 2, email: null, name: 'No Email', phone_number: null, additional_attributes: {} };
        yield { id: 3, email: 'c@example.com', name: 'Charlie', phone_number: null, additional_attributes: {} };
      }),
      listConversations: vi.fn(async function* () {
        yield { id: 101, status: 'open', inbox_name: 'Chat', created_at: 0, updated_at: 0 };
      }),
    })),
  },
}));

vi.mock('../../../queue/queue.js', () => ({
  enqueueJob: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('ioredis', () => ({
  default: vi.fn(() => ({
    set: vi.fn().mockResolvedValue('OK'),
    sismember: vi.fn().mockResolvedValue(0),
    sadd: vi.fn().mockResolvedValue(1),
    quit: vi.fn().mockResolvedValue(undefined),
  })),
}));

import { runChatwootBackfill } from '../../backfill/chatwoot-backfill.js';
import { enqueueJob } from '../../../queue/queue.js';

const mockEnqueue = enqueueJob as ReturnType<typeof vi.fn>;

describe('chatwoot-backfill', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
  });

  it('processes contacts with email, skips those without', async () => {
    const result = await runChatwootBackfill();
    // 2 contacts with email + 1 conversation = 3 processed, 1 skipped
    expect(result.processed).toBe(3);
    expect(result.skipped).toBe(1);
    expect(result.errors).toBe(0);
  });

  it('enqueues contact_created events for contacts with email', async () => {
    await runChatwootBackfill();
    const contactEvents = mockEnqueue.mock.calls
      .filter((call) => (call as [{ type: string }])[0].type === 'contact_created')
      .map((call) => (call as [{ externalId: string }])[0].externalId);
    expect(contactEvents).toContain('1');
    expect(contactEvents).toContain('3');
    expect(contactEvents).not.toContain('2');
  });

  it('enqueues a conversation_created event', async () => {
    await runChatwootBackfill();
    const convEvents = mockEnqueue.mock.calls
      .filter((call) => (call as [{ type: string }])[0].type === 'conversation_created');
    expect(convEvents).toHaveLength(1);
  });
});
