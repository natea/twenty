// Ghost backfill: paginate all members, synthesize member.added events,
// and enqueue them for processing.
//
// Cursor stored in Redis: backfill:ghost:cursor (last seen member id)

import IORedis from 'ioredis';
import { GhostClient } from '../../../shared/clients/ghost.js';
import { deriveEventId, type SyncEvent } from '../../../shared/types/sync-event.js';
import { enqueueJob } from '../queue/queue.js';

// Resumable cursor: track every member ID we've enqueued so a re-run skips them.
const SEEN_KEY = 'backfill:ghost:seen';

export type BackfillResult = {
  processed: number;
  skipped: number;
  errors: number;
};

export async function runGhostBackfill(): Promise<BackfillResult> {
  const redis = new IORedis(
    process.env['REDIS_URL'] ?? 'redis://localhost:6379',
    { maxRetriesPerRequest: null },
  );

  const ghost = GhostClient.fromEnv();
  let processed = 0;
  let skipped = 0;
  let errors = 0;

  try {
    for await (const member of ghost.listMembers()) {
      if (!member.email) {
        skipped++;
        continue;
      }

      if ((await redis.sismember(SEEN_KEY, member.id)) === 1) {
        skipped++;
        continue;
      }

      try {
        const event: SyncEvent = {
          id: '',
          source: 'ghost',
          type: 'member.added',
          externalId: member.id,
          payload: {
            member: {
              current: member,
              previous: undefined,
            },
          },
          receivedAt: new Date().toISOString(),
        };
        event.id = deriveEventId(event);
        await enqueueJob(event);
        processed++;
        await redis.sadd(SEEN_KEY, member.id);
      } catch (err) {
        errors++;
        console.error(
          `[ghost-backfill] Error enqueueing member ${member.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  } finally {
    await redis.quit();
  }

  return { processed, skipped, errors };
}
