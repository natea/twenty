// Echo-guard: detect whether an inbound webhook was triggered by our own
// outbound write to the downstream system, to avoid infinite sync loops.
//
// Strategy: when we write to Chatwoot/Ghost, we tag the write with a
// lastSyncSource='twenty' + lastSyncSourceAt timestamp. We store the
// fingerprint of that write in Redis for a short TTL. When the webhook
// arrives, we check if the fingerprint matches our stored write.

import type { Redis } from 'ioredis';
import crypto from 'crypto';

const ECHO_TTL_SECONDS = 60; // 1 minute — upstream should echo back quickly
const KEY_PREFIX = 'sync:echo:';

export type EchoFingerprint = {
  source: 'chatwoot' | 'ghost';
  externalId: string;
  // The timestamp we stamped the outbound write with (ISO string)
  syncedAt: string;
};

function buildKey(fp: Pick<EchoFingerprint, 'source' | 'externalId'>): string {
  return `${KEY_PREFIX}${fp.source}:${fp.externalId}`;
}

function hashSyncedAt(syncedAt: string): string {
  return crypto.createHash('sha256').update(syncedAt).digest('hex').slice(0, 16);
}

/**
 * Register an outbound write so we can detect the echo when the webhook arrives.
 */
export async function registerOutboundWrite(
  redis: Redis,
  fp: EchoFingerprint,
): Promise<void> {
  await redis.set(
    buildKey(fp),
    hashSyncedAt(fp.syncedAt),
    'EX',
    ECHO_TTL_SECONDS,
  );
}

/**
 * Returns `true` if the inbound webhook looks like an echo from our own write.
 * The `syncedAt` value comes from the `additional_attributes.lastSyncSourceAt`
 * field (Chatwoot) or `updated_at` approximation (Ghost).
 */
export async function isEcho(
  redis: Redis,
  fp: EchoFingerprint,
): Promise<boolean> {
  const stored = await redis.get(buildKey(fp));
  if (stored === null) return false;
  return stored === hashSyncedAt(fp.syncedAt);
}

/**
 * Clear the echo marker once we have confirmed the echo was processed
 * (or when we want to allow re-processing).
 */
export async function clearEchoMarker(
  redis: Redis,
  fp: Pick<EchoFingerprint, 'source' | 'externalId'>,
): Promise<void> {
  await redis.del(buildKey(fp));
}
