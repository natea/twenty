import { describe, it, expect } from 'vitest';
import { deriveEventId } from '../../../../shared/types/sync-event.js';

const baseEvent = {
  source: 'chatwoot' as const,
  type: 'contact_created',
  externalId: '42',
  payload: { id: 42, email: 'alice@example.com', name: 'Alice' },
};

describe('deriveEventId', () => {
  it('is deterministic for the same input', () => {
    const id1 = deriveEventId(baseEvent);
    const id2 = deriveEventId(baseEvent);
    expect(id1).toBe(id2);
  });

  it('returns a non-empty hex string', () => {
    const id = deriveEventId(baseEvent);
    expect(id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('differs when source changes', () => {
    const id1 = deriveEventId(baseEvent);
    const id2 = deriveEventId({ ...baseEvent, source: 'ghost' });
    expect(id1).not.toBe(id2);
  });

  it('differs when type changes', () => {
    const id1 = deriveEventId(baseEvent);
    const id2 = deriveEventId({ ...baseEvent, type: 'contact_updated' });
    expect(id1).not.toBe(id2);
  });

  it('differs when externalId changes', () => {
    const id1 = deriveEventId(baseEvent);
    const id2 = deriveEventId({ ...baseEvent, externalId: '99' });
    expect(id1).not.toBe(id2);
  });

  it('differs when payload changes', () => {
    const id1 = deriveEventId(baseEvent);
    const id2 = deriveEventId({
      ...baseEvent,
      payload: { ...baseEvent.payload, email: 'bob@example.com' },
    });
    expect(id1).not.toBe(id2);
  });

  it('produces different IDs for different sources (collision resistance)', () => {
    const ids = new Set<string>();
    for (const source of ['chatwoot', 'ghost'] as const) {
      for (const type of ['contact_created', 'member.added']) {
        for (const id of ['1', '2', '3']) {
          ids.add(
            deriveEventId({ source, type, externalId: id, payload: {} }),
          );
        }
      }
    }
    // All 12 should be unique
    expect(ids.size).toBe(12);
  });
});
