// Chatwoot backfill: paginate all contacts and conversations, synthesize
// contact_created/conversation_created events, and enqueue them for processing.
//
// Cursor stored in Redis: backfill:chatwoot:cursor (page number)

import IORedis from 'ioredis';
import { ChatwootClient } from '../../../shared/clients/chatwoot.js';
import { deriveEventId, type SyncEvent } from '../../../shared/types/sync-event.js';
import { enqueueJob } from '../queue/queue.js';

// Resumable cursor: track every external ID we've enqueued so a re-run skips them.
// Spec: backfill MUST resume without re-enqueueing already-processed records.
const SEEN_CONTACTS_KEY = 'backfill:chatwoot:seen:contacts';
const SEEN_CONVERSATIONS_KEY = 'backfill:chatwoot:seen:conversations';

export type BackfillResult = {
  processed: number;
  skipped: number;
  errors: number;
};

export async function runChatwootBackfill(): Promise<BackfillResult> {
  const redis = new IORedis(
    process.env['REDIS_URL'] ?? 'redis://localhost:6379',
    { maxRetriesPerRequest: null },
  );

  const chatwoot = ChatwootClient.fromEnv();
  let processed = 0;
  let skipped = 0;
  let errors = 0;

  try {
    // Contacts
    for await (const contact of chatwoot.listContacts()) {
      if (!contact.email) {
        skipped++;
        continue;
      }

      const contactId = String(contact.id);
      if ((await redis.sismember(SEEN_CONTACTS_KEY, contactId)) === 1) {
        skipped++;
        continue;
      }

      try {
        const event: SyncEvent = {
          id: '',
          source: 'chatwoot',
          type: 'contact_created',
          externalId: contactId,
          payload: contact,
          receivedAt: new Date().toISOString(),
        };
        event.id = deriveEventId(event);
        await enqueueJob(event);
        processed++;

        await redis.sadd(SEEN_CONTACTS_KEY, contactId);
      } catch (err) {
        errors++;
        console.error(
          `[chatwoot-backfill] Error enqueueing contact ${contact.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    // Conversations
    for await (const conversation of chatwoot.listConversations('all')) {
      const convId = String(conversation.id);
      if ((await redis.sismember(SEEN_CONVERSATIONS_KEY, convId)) === 1) {
        skipped++;
        continue;
      }
      try {
        const event: SyncEvent = {
          id: '',
          source: 'chatwoot',
          type: 'conversation_created',
          externalId: convId,
          payload: conversation,
          receivedAt: new Date().toISOString(),
        };
        event.id = deriveEventId(event);
        await enqueueJob(event);
        processed++;
        await redis.sadd(SEEN_CONVERSATIONS_KEY, convId);
      } catch (err) {
        errors++;
        console.error(
          `[chatwoot-backfill] Error enqueueing conversation ${conversation.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  } finally {
    await redis.quit();
  }

  return { processed, skipped, errors };
}
