import { Worker, type Job, UnrecoverableError } from 'bullmq';
import IORedis from 'ioredis';
import type { SyncEvent } from '../../../shared/types/sync-event.js';
import { claimEvent, forgetEvent } from '../../../shared/engine/idempotency.js';
import { TwentyClient } from '../../../shared/engine/twenty-client.js';
import { QUEUE_NAME } from './queue.js';
import { handleChatwootContactJob } from '../handlers/chatwoot-contact.js';
import { handleChatwootConversationJob } from '../handlers/chatwoot-conversation.js';
import { handleGhostMemberJob } from '../handlers/ghost-member.js';

const CONTACT_EVENTS = new Set([
  'contact_created',
  'contact_updated',
  'contact_deleted',
]);

const CONVERSATION_EVENTS = new Set([
  'conversation_created',
  'conversation_updated',
  'conversation_resolved',
  'conversation_deleted',
]);

const GHOST_MEMBER_EVENTS = new Set([
  'member.added',
  'member.edited',
  'member.deleted',
]);

export function startWorker(): Worker {
  const redis = new IORedis(
    process.env['REDIS_URL'] ?? 'redis://localhost:6379',
    { maxRetriesPerRequest: null },
  );

  const twenty = TwentyClient.fromEnv();

  const worker = new Worker(
    QUEUE_NAME,
    async (job: Job<SyncEvent>) => {
      const event = job.data;

      // Idempotency: claim the event, but RELEASE on failure so retries can
      // re-claim. The earlier "claim once at top" pattern silently turned
      // every retry into a no-op success after the first failure.
      const claimed = await claimEvent(redis, event.id);
      if (!claimed) {
        console.info(
          `[worker] Skipping duplicate event ${event.id} (${event.source}:${event.type})`,
        );
        return;
      }

      try {
        await dispatch(twenty, redis, event);
        // success: keep the claim so duplicate re-deliveries are dropped
      } catch (err) {
        const isLastAttempt =
          job.attemptsMade >= (job.opts.attempts ?? 5) - 1;

        if (isLastAttempt) {
          // Permanent failure — record a SyncIssue. Keep the claim so the
          // failed event isn't re-attempted forever; operator must clear it.
          await twenty.createSyncIssue({
            source: event.source,
            externalId: event.externalId,
            eventType: event.type,
            errorMessage:
              err instanceof Error ? err.message : String(err),
            rawPayload: JSON.stringify(event.payload),
          });
          throw new UnrecoverableError(
            `Sync failed after all retries: ${err instanceof Error ? err.message : String(err)}`,
          );
        }

        // Transient failure — release the claim so the BullMQ retry can
        // actually do the work next time.
        await forgetEvent(redis, event.id);
        throw err;
      }
    },
    { connection: redis },
  );

  worker.on('failed', (job, err) => {
    console.error(
      `[worker] Job ${job?.id ?? 'unknown'} failed: ${err.message}`,
    );
  });

  return worker;
}

async function dispatch(
  twenty: TwentyClient,
  redis: IORedis,
  event: SyncEvent,
): Promise<void> {
  if (CONTACT_EVENTS.has(event.type)) {
    await handleChatwootContactJob(twenty, redis, event);
    return;
  }
  if (CONVERSATION_EVENTS.has(event.type)) {
    await handleChatwootConversationJob(twenty, redis, event);
    return;
  }
  if (GHOST_MEMBER_EVENTS.has(event.type)) {
    await handleGhostMemberJob(twenty, redis, event);
    return;
  }
  console.warn(`[worker] No handler for event type: ${event.type}`);
}
