import { Queue, type JobsOptions } from 'bullmq';
import IORedis from 'ioredis';
import type { SyncEvent } from '../../../shared/types/sync-event.js';
import { RETRY_JOB_OPTIONS } from '../../../shared/engine/retry.js';

export const QUEUE_NAME = 'contact-sync';

let _queue: Queue | undefined;
let _redis: IORedis | undefined;

function getRedis(): IORedis {
  if (!_redis) {
    _redis = new IORedis(process.env['REDIS_URL'] ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: null, // required by BullMQ
    });
  }
  return _redis;
}

export function getQueue(): Queue {
  if (!_queue) {
    _queue = new Queue(QUEUE_NAME, {
      connection: getRedis(),
      defaultJobOptions: RETRY_JOB_OPTIONS as JobsOptions,
    });
  }
  return _queue;
}

/**
 * Enqueue a sync event for processing by the worker.
 *
 * Jobs are grouped by `${source}:${externalId}` to ensure ordering per entity.
 */
export async function enqueueJob(event: SyncEvent): Promise<void> {
  const queue = getQueue();
  const jobGroup = `${event.source}:${event.externalId}`;

  await queue.add(
    event.type,
    event,
    {
      ...RETRY_JOB_OPTIONS,
      jobId: event.id, // deterministic jobId enables BullMQ-level deduplication
      // BullMQ Pro group support (falls back to no-op in OSS)
      group: { id: jobGroup },
    } as JobsOptions,
  );
}

export async function closeQueue(): Promise<void> {
  await _queue?.close();
  await _redis?.quit();
  _queue = undefined;
  _redis = undefined;
}
