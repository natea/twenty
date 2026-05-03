import { z } from 'zod';
import {
  ChatwootContactWebhookPayloadSchema,
  ChatwootConversationWebhookPayloadSchema,
} from '../../../shared/types/chatwoot.js';
import { deriveEventId, type SyncEvent } from '../../../shared/types/sync-event.js';
import { enqueueJob } from '../queue/queue.js';

// Loose top-level schema to determine which handler to invoke
const TopLevelEventSchema = z.object({
  event: z.string(),
});

export async function handleChatwootWebhook(body: unknown): Promise<void> {
  const top = TopLevelEventSchema.safeParse(body);
  if (!top.success) {
    console.warn('[chatwoot-handler] Missing event field, ignoring');
    return;
  }

  const { event } = top.data;

  if (
    event === 'contact_created' ||
    event === 'contact_updated' ||
    event === 'contact_deleted'
  ) {
    await handleContactEvent(event, body);
    return;
  }

  if (
    event === 'conversation_created' ||
    event === 'conversation_updated' ||
    // Resolution is delivered as conversation_status_changed; downstream handler
    // should branch on the payload's status field.
    event === 'conversation_status_changed' ||
    event === 'conversation_deleted'
  ) {
    await handleConversationEvent(event, body);
    return;
  }

  console.warn(`[chatwoot-handler] Unknown event type: ${event}`);
}

async function handleContactEvent(
  event: string,
  rawBody: unknown,
): Promise<void> {
  const parsed = ChatwootContactWebhookPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    console.warn('[chatwoot-handler] Failed to parse contact event:', parsed.error.message);
    return;
  }

  // Chatwoot inlines all contact fields at the top level alongside `event`.
  const { event: _ignored, ...contact } = parsed.data;

  // Missing email is allowed through to the worker, which records a
  // `SyncIssue { kind: missing_email }` per spec.
  const syncEvent: SyncEvent = {
    id: '',
    source: 'chatwoot',
    type: event,
    externalId: String(contact.id),
    payload: contact,
    receivedAt: new Date().toISOString(),
  };
  syncEvent.id = deriveEventId(syncEvent);

  await enqueueJob(syncEvent);
  console.log(`[chatwoot-handler] Enqueued ${event} for ${syncEvent.externalId}`);
}

async function handleConversationEvent(
  event: string,
  rawBody: unknown,
): Promise<void> {
  const parsed = ChatwootConversationWebhookPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    console.warn(
      '[chatwoot-handler] Failed to parse conversation event:',
      parsed.error.message,
    );
    return;
  }

  const { event: _ignored, changed_attributes: _changes, ...conversation } = parsed.data;

  const syncEvent: SyncEvent = {
    id: '',
    source: 'chatwoot',
    type: event,
    externalId: String(conversation.id),
    payload: conversation,
    receivedAt: new Date().toISOString(),
  };
  syncEvent.id = deriveEventId(syncEvent);

  await enqueueJob(syncEvent);
  console.log(`[chatwoot-handler] Enqueued ${event} for ${syncEvent.externalId}`);
}
