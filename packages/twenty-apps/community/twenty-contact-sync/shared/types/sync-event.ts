import crypto from 'crypto';

export type SyncSource = 'chatwoot' | 'ghost';

export type SyncEvent<T = unknown> = {
  id: string;
  source: SyncSource;
  type: string;
  externalId: string;
  payload: T;
  receivedAt: string;
};

export function deriveEventId(
  e: Omit<SyncEvent, 'id' | 'receivedAt'>,
): string {
  const payloadHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(e.payload))
    .digest('hex')
    .slice(0, 16);
  return crypto
    .createHash('sha256')
    .update(`${e.source}:${e.type}:${e.externalId}:${payloadHash}`)
    .digest('hex');
}
