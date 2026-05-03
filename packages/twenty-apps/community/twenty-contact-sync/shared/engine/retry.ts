import type { JobsOptions } from 'bullmq';

// BullMQ retry configuration constants for sync jobs.
// 5 attempts with exponential backoff starting at 1000 ms.

export const RETRY_ATTEMPTS = 5;
export const RETRY_INITIAL_DELAY_MS = 1000;

export const RETRY_JOB_OPTIONS: Pick<
  JobsOptions,
  'attempts' | 'backoff' | 'removeOnComplete' | 'removeOnFail'
> = {
  attempts: RETRY_ATTEMPTS,
  backoff: {
    type: 'exponential',
    delay: RETRY_INITIAL_DELAY_MS,
  },
  // Keep last 100 completed jobs for debugging; keep all failures
  removeOnComplete: { count: 100 },
  removeOnFail: false,
};

/**
 * Compute the expected delay (ms) for a given attempt number (1-indexed).
 * Useful for tests and observability dashboards.
 */
export function computeBackoffDelay(attemptNumber: number): number {
  // BullMQ exponential formula: delay * 2^(attempt - 1)
  return RETRY_INITIAL_DELAY_MS * Math.pow(2, attemptNumber - 1);
}
