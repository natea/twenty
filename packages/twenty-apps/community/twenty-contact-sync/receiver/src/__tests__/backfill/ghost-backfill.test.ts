import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../../shared/clients/ghost.js', () => ({
  GhostClient: {
    fromEnv: vi.fn(() => ({
      listMembers: vi.fn(async function* () {
        yield { id: 'g1', email: 'alice@example.com', name: 'Alice', subscribed: true, status: 'free', labels: [] };
        yield { id: 'g2', email: '', name: 'No Email', subscribed: false, status: 'free', labels: [] };
        yield { id: 'g3', email: 'charlie@example.com', name: 'Charlie', subscribed: true, status: 'paid', labels: [] };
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

import { runGhostBackfill } from '../../backfill/ghost-backfill.js';
import { enqueueJob } from '../../../queue/queue.js';

const mockEnqueue = enqueueJob as ReturnType<typeof vi.fn>;

describe('ghost-backfill', () => {
  beforeEach(() => {
    mockEnqueue.mockClear();
  });

  it('processes members with email, skips those without', async () => {
    const result = await runGhostBackfill();
    expect(result.processed).toBe(2);
    expect(result.skipped).toBe(1);
    expect(result.errors).toBe(0);
  });

  it('enqueues member.added events for members with email', async () => {
    await runGhostBackfill();
    const events = mockEnqueue.mock.calls.map(
      (call) => (call as [{ type: string; externalId: string }])[0],
    );
    expect(events).toHaveLength(2);
    expect(events.every((e) => e.type === 'member.added')).toBe(true);
    const ids = events.map((e) => e.externalId);
    expect(ids).toContain('g1');
    expect(ids).toContain('g3');
    expect(ids).not.toContain('g2');
  });
});
