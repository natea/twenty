// Redis-backed event deduplication using SETNX with 24-hour TTL.
// Guarantees that each unique event ID is processed at most once.

import type { Redis } from 'ioredis';

const EVENT_TTL_SECONDS = 24 * 60 * 60; // 24 hours
const KEY_PREFIX = 'sync:dedup:';

/**
 * Attempt to claim an event for processing.
 *
 * Returns `true` if the event is new (caller should process it).
 * Returns `false` if the event has already been seen (skip processing).
 */
export async function claimEvent(
  redis: Redis,
  eventId: string,
): Promise<boolean> {
  // SET key value NX EX ttl — atomic SETNX + expiry
  const result = await redis.set(
    `${KEY_PREFIX}${eventId}`,
    '1',
    'EX',
    EVENT_TTL_SECONDS,
    'NX',
  );
  // result is 'OK' when the key was set (new event), null when it already existed
  return result === 'OK';
}

/**
 * Check whether an event has already been claimed (without claiming it).
 * Useful for dry-run / inspection scenarios.
 */
export async function isEventSeen(
  redis: Redis,
  eventId: string,
): Promise<boolean> {
  const val = await redis.get(`${KEY_PREFIX}${eventId}`);
  return val !== null;
}

/**
 * Remove a dedup key (e.g. to allow reprocessing during testing).
 */
export async function forgetEvent(
  redis: Redis,
  eventId: string,
): Promise<void> {
  await redis.del(`${KEY_PREFIX}${eventId}`);
}
