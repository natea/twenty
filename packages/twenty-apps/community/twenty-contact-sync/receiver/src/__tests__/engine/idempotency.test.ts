import { describe, it, expect, beforeEach } from 'vitest';
import { claimEvent, isEventSeen, forgetEvent } from '../../../../shared/engine/idempotency.js';

// Use ioredis-mock for unit tests
const RedisMock = (await import('ioredis-mock')).default;

describe('idempotency', () => {
  let redis: InstanceType<typeof RedisMock>;

  beforeEach(() => {
    redis = new RedisMock();
  });

  it('claims a new event (returns true)', async () => {
    const claimed = await claimEvent(redis as never, 'evt-001');
    expect(claimed).toBe(true);
  });

  it('rejects a duplicate event (returns false)', async () => {
    await claimEvent(redis as never, 'evt-002');
    const second = await claimEvent(redis as never, 'evt-002');
    expect(second).toBe(false);
  });

  it('allows different event IDs independently', async () => {
    const a = await claimEvent(redis as never, 'evt-aaa');
    const b = await claimEvent(redis as never, 'evt-bbb');
    expect(a).toBe(true);
    expect(b).toBe(true);
  });

  it('isEventSeen returns false before claim', async () => {
    const seen = await isEventSeen(redis as never, 'never-seen');
    expect(seen).toBe(false);
  });

  it('isEventSeen returns true after claim', async () => {
    await claimEvent(redis as never, 'evt-check');
    const seen = await isEventSeen(redis as never, 'evt-check');
    expect(seen).toBe(true);
  });

  it('forgetEvent allows re-claiming', async () => {
    await claimEvent(redis as never, 'evt-forget');
    await forgetEvent(redis as never, 'evt-forget');
    const reclaimed = await claimEvent(redis as never, 'evt-forget');
    expect(reclaimed).toBe(true);
  });
});
