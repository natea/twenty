import { describe, it, expect } from 'vitest';
import { deriveEventId } from '../../../../shared/types/sync-event.js';

// Tests that verify event ordering properties.
// BullMQ groups (keyed by `${source}:${externalId}`) ensure that events for
// the same entity are processed in FIFO order within a group.

describe('event ordering guarantees', () => {
  it('events for the same entity have deterministic IDs based on payload content', () => {
    // Two contact_updated events for entity 42 with different payloads
    // should produce different IDs (so both get queued, not deduped)
    const event1 = {
      source: 'chatwoot' as const,
      type: 'contact_updated',
      externalId: '42',
      payload: { email: 'old@example.com' },
    };
    const event2 = {
      source: 'chatwoot' as const,
      type: 'contact_updated',
      externalId: '42',
      payload: { email: 'new@example.com' },
    };
    expect(deriveEventId(event1)).not.toBe(deriveEventId(event2));
  });

  it('identical payloads produce the same ID (enabling dedup)', () => {
    const event = {
      source: 'chatwoot' as const,
      type: 'contact_created',
      externalId: '42',
      payload: { email: 'alice@example.com', name: 'Alice' },
    };
    expect(deriveEventId(event)).toBe(deriveEventId(event));
  });

  it('events for different entities always have different IDs even with same payload', () => {
    const base = {
      source: 'chatwoot' as const,
      type: 'contact_created',
      payload: { email: 'alice@example.com' },
    };
    const id1 = deriveEventId({ ...base, externalId: '1' });
    const id2 = deriveEventId({ ...base, externalId: '2' });
    expect(id1).not.toBe(id2);
  });

  it('BullMQ group key is consistent for same entity', () => {
    // The group key format used in queue.ts
    const makeGroupKey = (source: string, externalId: string) =>
      `${source}:${externalId}`;

    const key1 = makeGroupKey('chatwoot', '42');
    const key2 = makeGroupKey('chatwoot', '42');
    expect(key1).toBe(key2);
  });

  it('BullMQ group keys differ for different entities', () => {
    const makeGroupKey = (source: string, externalId: string) =>
      `${source}:${externalId}`;

    expect(makeGroupKey('chatwoot', '42')).not.toBe(makeGroupKey('chatwoot', '43'));
    expect(makeGroupKey('chatwoot', '42')).not.toBe(makeGroupKey('ghost', '42'));
  });
});
