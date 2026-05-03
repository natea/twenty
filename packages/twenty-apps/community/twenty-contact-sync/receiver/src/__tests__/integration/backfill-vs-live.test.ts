import { describe, it, expect } from 'vitest';
import { deriveEventId } from '../../../../shared/types/sync-event.js';

// Verify that backfill events and live webhook events for the same contact
// produce DIFFERENT event IDs (because receivedAt differs) — this is intentional:
// backfill and live events are separate logical events. Idempotency is handled
// by the deterministic jobId in queue.ts (which uses the event.id = deriveEventId).
//
// However, the SAME live webhook delivered twice should produce the same ID.

describe('backfill vs live event deduplication', () => {
  const chatwootContact = {
    id: 42,
    email: 'alice@example.com',
    name: 'Alice',
    phone_number: null,
    additional_attributes: {},
  };

  it('backfill event and live event for same contact have different IDs (different payload shapes)', () => {
    // Backfill synthesizes contact_created with the contact object directly
    const backfillEvent = {
      source: 'chatwoot' as const,
      type: 'contact_created',
      externalId: '42',
      payload: chatwootContact,
    };

    // Live webhook might have additional fields in payload
    const liveEvent = {
      source: 'chatwoot' as const,
      type: 'contact_updated', // live events are usually updated
      externalId: '42',
      payload: { ...chatwootContact, name: 'Alice Updated' },
    };

    expect(deriveEventId(backfillEvent)).not.toBe(deriveEventId(liveEvent));
  });

  it('two identical live webhooks produce the same event ID (deduplication)', () => {
    const event = {
      source: 'chatwoot' as const,
      type: 'contact_created',
      externalId: '42',
      payload: chatwootContact,
    };
    expect(deriveEventId(event)).toBe(deriveEventId(event));
  });

  it('backfill contact_created for a member that already exists via live webhook is safe', () => {
    // In this scenario: live contact_created already ran.
    // Backfill fires contact_created with identical payload.
    // => same event ID => BullMQ deduplicates via jobId => no double-processing.
    const payload = { id: 42, email: 'alice@example.com', name: 'Alice', phone_number: null, additional_attributes: {} };
    const live = { source: 'chatwoot' as const, type: 'contact_created', externalId: '42', payload };
    const backfill = { source: 'chatwoot' as const, type: 'contact_created', externalId: '42', payload };

    // Same payload => same ID => BullMQ dedup handles it
    expect(deriveEventId(live)).toBe(deriveEventId(backfill));
  });
});
