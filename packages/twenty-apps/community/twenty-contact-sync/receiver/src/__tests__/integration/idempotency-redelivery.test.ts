import { describe, it, expect, beforeEach } from 'vitest';
import { claimEvent, forgetEvent } from '../../../../shared/engine/idempotency.js';

const RedisMock = (await import('ioredis-mock')).default;

// Simulate what happens when a webhook is delivered twice (e.g. network retry)
describe('idempotency redelivery simulation', () => {
  let redis: InstanceType<typeof RedisMock>;

  beforeEach(() => {
    redis = new RedisMock();
  });

  it('first delivery is processed, second is skipped', async () => {
    const eventId = 'chatwoot:contact_created:42:abc123';

    const first = await claimEvent(redis as never, eventId);
    const second = await claimEvent(redis as never, eventId);

    expect(first).toBe(true);   // should process
    expect(second).toBe(false); // should skip
  });

  it('after forgetting, event can be reprocessed', async () => {
    const eventId = 'test-redelivery-event';

    await claimEvent(redis as never, eventId);
    await forgetEvent(redis as never, eventId);
    const reclaimed = await claimEvent(redis as never, eventId);

    expect(reclaimed).toBe(true);
  });

  it('concurrent deliveries for different events are independent', async () => {
    const ids = ['evt-a', 'evt-b', 'evt-c'];
    const results = await Promise.all(
      ids.map((id) => claimEvent(redis as never, id)),
    );
    // All should succeed since they are different events
    expect(results.every((r) => r === true)).toBe(true);
  });
});
